-- Execute no SQL Editor do Supabase. Crie usuários em Authentication e complete perfis.
create type public.papel_usuario as enum ('aluno','professor','secretaria');
create type public.status_matricula as enum ('ativa','cancelada');
create type public.tipo_opcao as enum ('obrigatoria','alternativa');

create table public.cursos (id uuid primary key default gen_random_uuid(), nome text not null unique, creditos integer not null check (creditos > 0));
create table public.perfis (
 id uuid primary key references auth.users(id) on delete cascade, nome text not null, papel public.papel_usuario not null,
 curso_id uuid references public.cursos(id), criado_em timestamptz not null default now()
);
create table public.periodos_matricula (
 id uuid primary key default gen_random_uuid(), semestre text not null unique, inicio timestamptz not null, fim timestamptz not null,
 ativo boolean not null default true, check (fim > inicio)
);
create unique index um_periodo_ativo on public.periodos_matricula(ativo) where ativo;
create table public.disciplinas (
 id uuid primary key default gen_random_uuid(), codigo text not null, nome text not null, creditos integer not null check (creditos > 0),
 professor_id uuid references public.perfis(id), semestre text not null, status text not null default 'aberta' check (status in ('aberta','mantida','cancelada')),
 unique(codigo, semestre)
);
create table public.curriculos (
 id uuid primary key default gen_random_uuid(), curso_id uuid not null references public.cursos(id) on delete cascade,
 semestre text not null, unique(curso_id, semestre)
);
create table public.itens_curriculo (
 curriculo_id uuid not null references public.curriculos(id) on delete cascade,
 disciplina_id uuid not null references public.disciplinas(id) on delete cascade,
 obrigatoria boolean not null default true, primary key(curriculo_id, disciplina_id)
);
create table public.matriculas (
 id uuid primary key default gen_random_uuid(), aluno_id uuid not null references public.perfis(id),
 disciplina_id uuid not null references public.disciplinas(id), tipo_opcao public.tipo_opcao not null,
 semestre text not null, status public.status_matricula not null default 'ativa', criada_em timestamptz not null default now()
);
create unique index uma_matricula_ativa_por_aluno_disciplina on public.matriculas(aluno_id,disciplina_id,semestre) where status='ativa';
create index matriculas_disciplina_ativas on public.matriculas(disciplina_id) where status='ativa';
create table public.outbox_cobrancas (
 id bigint generated always as identity primary key, matricula_id uuid not null unique references public.matriculas(id),
 payload jsonb not null, status text not null default 'pendente' check (status in ('pendente','enviado','erro')),
 criada_em timestamptz not null default now()
);

create function public.papel_atual() returns public.papel_usuario language sql stable security definer set search_path=public as $$
 select papel from public.perfis where id=auth.uid()
$$;
alter table public.cursos enable row level security;
alter table public.perfis enable row level security;
alter table public.periodos_matricula enable row level security;
alter table public.disciplinas enable row level security;
alter table public.curriculos enable row level security;
alter table public.itens_curriculo enable row level security;
alter table public.matriculas enable row level security;
alter table public.outbox_cobrancas enable row level security;
create policy "read courses" on public.cursos for select to authenticated using (true);
create policy "read profiles" on public.perfis for select to authenticated using (
 id=auth.uid() or public.papel_atual()='secretaria' or
 (public.papel_atual()='professor' and papel='aluno' and exists(select 1 from public.disciplinas d join public.matriculas m on m.disciplina_id=d.id where d.professor_id=auth.uid() and m.aluno_id=perfis.id and m.status='ativa'))
);
create policy "read periods" on public.periodos_matricula for select to authenticated using (true);
create policy "manage periods" on public.periodos_matricula for all to authenticated using (public.papel_atual()='secretaria') with check (public.papel_atual()='secretaria');
create policy "read disciplines" on public.disciplinas for select to authenticated using (true);
create policy "manage disciplines" on public.disciplinas for all to authenticated using (public.papel_atual()='secretaria') with check (public.papel_atual()='secretaria');
create policy "read curricula" on public.curriculos for select to authenticated using (true);
create policy "manage curricula" on public.curriculos for all to authenticated using (public.papel_atual()='secretaria') with check (public.papel_atual()='secretaria');
create policy "read curriculum items" on public.itens_curriculo for select to authenticated using (true);
create policy "manage curriculum items" on public.itens_curriculo for all to authenticated using (public.papel_atual()='secretaria') with check (public.papel_atual()='secretaria');
create policy "students and relevant faculty read enrollments" on public.matriculas for select to authenticated using (aluno_id=auth.uid() or exists(select 1 from public.disciplinas d where d.id=disciplina_id and d.professor_id=auth.uid()) or public.papel_atual()='secretaria');
create policy "read billing outbox" on public.outbox_cobrancas for select to authenticated using (public.papel_atual()='secretaria');

create function public.solicitar_matricula(p_disciplina_id uuid,p_tipo_opcao public.tipo_opcao,p_semestre text)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_periodo public.periodos_matricula%rowtype; v_qtd integer; v_total integer;
begin
 if public.papel_atual() <> 'aluno' then raise exception 'Apenas alunos podem se matricular'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
 select * into v_periodo from public.periodos_matricula where semestre=p_semestre and ativo and now() between inicio and fim;
 if not found then raise exception 'Período de matrícula fechado'; end if;
 perform 1 from public.disciplinas where id=p_disciplina_id and semestre=p_semestre and status='aberta' for update;
 if not found then raise exception 'Disciplina indisponível'; end if;
 select count(*) into v_qtd from public.matriculas where aluno_id=auth.uid() and semestre=p_semestre and status='ativa' and tipo_opcao=p_tipo_opcao;
 select count(*) into v_total from public.matriculas where aluno_id=auth.uid() and semestre=p_semestre and status='ativa';
 if p_tipo_opcao='obrigatoria' and v_qtd>=4 then raise exception 'Limite de quatro opções obrigatórias atingido'; end if;
 if p_tipo_opcao='alternativa' and v_qtd>=2 then raise exception 'Limite de duas alternativas atingido'; end if;
 if v_total>=6 then raise exception 'Limite total de seis opções atingido'; end if;
 if (select count(*) from public.matriculas where disciplina_id=p_disciplina_id and status='ativa')>=60 then raise exception 'Disciplina lotada (60 alunos)'; end if;
 insert into public.matriculas(aluno_id,disciplina_id,tipo_opcao,semestre) values(auth.uid(),p_disciplina_id,p_tipo_opcao,p_semestre) returning id into v_id;
 insert into public.outbox_cobrancas(matricula_id,payload) values(v_id,jsonb_build_object('matricula_id',v_id,'aluno_id',auth.uid()));
 return v_id;
end $$;
create function public.disciplinas_disponiveis(p_semestre text)
returns table(id uuid,nome text,codigo text,creditos integer,professor_nome text,inscritos bigint)
language sql stable security definer set search_path=public as $$
 select d.id,d.nome,d.codigo,d.creditos,p.nome,
   (select count(*) from public.matriculas m where m.disciplina_id=d.id and m.status='ativa')
 from public.disciplinas d left join public.perfis p on p.id=d.professor_id
 where d.semestre=p_semestre and d.status='aberta' and auth.uid() is not null
 order by d.codigo
$$;
create function public.cancelar_matricula(p_matricula_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 if public.papel_atual()<>'aluno' then raise exception 'Apenas alunos podem cancelar'; end if;
 if not exists(select 1 from public.matriculas m join public.periodos_matricula p on p.semestre=m.semestre where m.id=p_matricula_id and m.aluno_id=auth.uid() and m.status='ativa' and p.ativo and now() between p.inicio and p.fim) then raise exception 'Matrícula não encontrada ou período fechado'; end if;
 update public.matriculas set status='cancelada' where id=p_matricula_id;
end $$;
create function public.notificar_cobrancas(p_matricula_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 if not exists(select 1 from public.matriculas where id=p_matricula_id and aluno_id=auth.uid() and status='ativa') then raise exception 'Matrícula inválida'; end if;
 insert into public.outbox_cobrancas(matricula_id,payload) values(p_matricula_id,jsonb_build_object('matricula_id',p_matricula_id,'aluno_id',auth.uid())) on conflict(matricula_id) do nothing;
end $$;
create function public.salvar_curriculo(p_curso_id uuid,p_semestre text,p_disciplinas jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_item jsonb;
begin
 if public.papel_atual()<>'secretaria' then raise exception 'Acesso restrito à secretaria'; end if;
 insert into public.curriculos(curso_id,semestre) values(p_curso_id,p_semestre) on conflict(curso_id,semestre) do update set semestre=excluded.semestre returning id into v_id;
 delete from public.itens_curriculo where curriculo_id=v_id;
 for v_item in select * from jsonb_array_elements(p_disciplinas) loop
  insert into public.itens_curriculo(curriculo_id,disciplina_id,obrigatoria) values(v_id,(v_item->>'id')::uuid,coalesce((v_item->>'obrigatoria')::boolean,true));
 end loop;
 return v_id;
end $$;
create function public.encerrar_semestre(p_semestre text) returns void language plpgsql security definer set search_path=public as $$
begin
 if public.papel_atual()<>'secretaria' then raise exception 'Acesso restrito à secretaria'; end if;
 update public.periodos_matricula set ativo=false where semestre=p_semestre;
 update public.disciplinas d set status='cancelada' where d.semestre=p_semestre and (select count(*) from public.matriculas m where m.disciplina_id=d.id and m.status='ativa') < 3;
 update public.matriculas m set status='cancelada' from public.disciplinas d where m.disciplina_id=d.id and d.semestre=p_semestre and d.status='cancelada' and m.status='ativa';
 update public.disciplinas set status='mantida' where semestre=p_semestre and status='aberta';
end $$;
create function public.abrir_periodo(p_semestre text,p_inicio timestamptz,p_fim timestamptz) returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid;
begin
 if public.papel_atual()<>'secretaria' then raise exception 'Acesso restrito à secretaria'; end if;
 if p_fim<=p_inicio then raise exception 'A data final deve ser posterior à inicial'; end if;
 update public.periodos_matricula set ativo=false where ativo;
 insert into public.periodos_matricula(semestre,inicio,fim,ativo) values(p_semestre,p_inicio,p_fim,true)
 on conflict(semestre) do update set inicio=excluded.inicio,fim=excluded.fim,ativo=true returning id into v_id;
 return v_id;
end $$;
revoke all on function public.solicitar_matricula(uuid,public.tipo_opcao,text) from public;
grant execute on function public.solicitar_matricula(uuid,public.tipo_opcao,text) to authenticated;
grant execute on function public.cancelar_matricula(uuid), public.notificar_cobrancas(uuid), public.salvar_curriculo(uuid,text,jsonb), public.encerrar_semestre(text), public.abrir_periodo(text,timestamptz,timestamptz) to authenticated;
grant execute on function public.disciplinas_disponiveis(text) to authenticated;
