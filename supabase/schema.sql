begin;

-- Execute no SQL Editor do Supabase. Crie usuários em Authentication e complete perfis.
create type public.papel_usuario as enum ('aluno','professor','secretaria');
create type public.status_matricula as enum ('ativa','cancelada');
create type public.tipo_opcao as enum ('obrigatoria','alternativa');

create table public.cursos (id uuid primary key default gen_random_uuid(), nome text not null unique, creditos integer not null check (creditos > 0));
create table public.perfis (
 id uuid primary key references auth.users(id) on delete cascade, nome text not null, email text not null unique, papel public.papel_usuario not null,
 curso_id uuid references public.cursos(id), departamento text, criado_em timestamptz not null default now()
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
 id bigint generated always as identity primary key, matricula_id uuid not null references public.matriculas(id), tipo_evento text not null check (tipo_evento in ('matricula','cancelamento')),
 payload jsonb not null, status text not null default 'pendente' check (status in ('pendente','processando','enviado','erro','cancelado')),
 tentativas integer not null default 0, erro text, reivindicado_em timestamptz, criada_em timestamptz not null default now(), unique(matricula_id,tipo_evento)
);
create table public.confirmacoes_matricula (
 aluno_id uuid not null references public.perfis(id) on delete cascade,
 semestre text not null, confirmada_em timestamptz not null default now(),
 primary key(aluno_id,semestre)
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
create policy "manage courses" on public.cursos for all to authenticated using (public.papel_atual()='secretaria') with check (public.papel_atual()='secretaria');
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
alter table public.confirmacoes_matricula enable row level security;
create policy "read own confirmations" on public.confirmacoes_matricula for select to authenticated using (aluno_id=auth.uid() or public.papel_atual()='secretaria');

create function public.solicitar_matricula(p_disciplina_id uuid,p_tipo_opcao public.tipo_opcao,p_semestre text)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_periodo public.periodos_matricula%rowtype; v_qtd integer; v_total integer;
begin
 if public.papel_atual() is distinct from 'aluno' then raise exception 'Apenas alunos podem se matricular'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
 select * into v_periodo from public.periodos_matricula where semestre=p_semestre and ativo and now() between inicio and fim;
 if not found then raise exception 'Período de matrícula fechado'; end if;
 if exists(select 1 from public.confirmacoes_matricula where aluno_id=auth.uid() and semestre=p_semestre) then raise exception 'Matrícula já confirmada. Cancele uma opção para reabrir.'; end if;
 perform 1 from public.disciplinas where id=p_disciplina_id and semestre=p_semestre and status='aberta' for update;
 if not found then raise exception 'Disciplina indisponível'; end if;
 select count(*) into v_qtd from public.matriculas where aluno_id=auth.uid() and semestre=p_semestre and status='ativa' and tipo_opcao=p_tipo_opcao;
 select count(*) into v_total from public.matriculas where aluno_id=auth.uid() and semestre=p_semestre and status='ativa';
 if p_tipo_opcao='obrigatoria' and v_qtd>=4 then raise exception 'Limite de quatro opções obrigatórias atingido'; end if;
 if p_tipo_opcao='alternativa' and v_qtd>=2 then raise exception 'Limite de duas alternativas atingido'; end if;
 if v_total>=6 then raise exception 'Limite total de seis opções atingido'; end if;
 if (select count(*) from public.matriculas where disciplina_id=p_disciplina_id and status='ativa')>=60 then raise exception 'Disciplina lotada (60 alunos)'; end if;
 if not exists (
  select 1 from public.perfis pf join public.curriculos c on c.curso_id=pf.curso_id and c.semestre=p_semestre
  join public.itens_curriculo i on i.curriculo_id=c.id and i.disciplina_id=p_disciplina_id
  where pf.id=auth.uid() and i.obrigatoria=(p_tipo_opcao='obrigatoria')
 ) then raise exception 'A disciplina não corresponde ao seu currículo ou ao tipo de opção'; end if;
 insert into public.matriculas(aluno_id,disciplina_id,tipo_opcao,semestre) values(auth.uid(),p_disciplina_id,p_tipo_opcao,p_semestre) returning id into v_id;
 insert into public.outbox_cobrancas(matricula_id,tipo_evento,payload)
 select v_id,'matricula',jsonb_build_object('evento','matricula','matricula_id',v_id,'aluno_id',m.aluno_id,'aluno_email',p.email,'disciplina_id',d.id,'codigo_disciplina',d.codigo,'disciplina',d.nome,'creditos',d.creditos,'semestre',m.semestre,'tipo_opcao',m.tipo_opcao)
 from public.matriculas m join public.disciplinas d on d.id=m.disciplina_id join public.perfis p on p.id=m.aluno_id where m.id=v_id;
 return v_id;
end $$;
create function public.disciplinas_disponiveis(p_semestre text)
returns table(id uuid,nome text,codigo text,creditos integer,professor_nome text,inscritos bigint,obrigatoria boolean)
language sql stable security definer set search_path=public as $$
 select d.id,d.nome,d.codigo,d.creditos,p.nome,
   (select count(*) from public.matriculas m where m.disciplina_id=d.id and m.status='ativa'), i.obrigatoria
 from public.perfis pf join public.curriculos c on c.curso_id=pf.curso_id and c.semestre=p_semestre
 join public.itens_curriculo i on i.curriculo_id=c.id
 join public.disciplinas d on d.id=i.disciplina_id and d.semestre=p_semestre and d.status='aberta'
 left join public.perfis p on p.id=d.professor_id
 where pf.id=auth.uid() and pf.papel='aluno'
 order by d.codigo
$$;
create function public.confirmar_matricula(p_semestre text) returns void language plpgsql security definer set search_path=public as $$
declare v_obrigatorias integer; v_alternativas integer;
begin
 if public.papel_atual() is distinct from 'aluno' then raise exception 'Apenas alunos podem confirmar'; end if;
 if not exists(select 1 from public.periodos_matricula where semestre=p_semestre and ativo and now() between inicio and fim) then raise exception 'Período de matrícula fechado'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
 select count(*) filter(where tipo_opcao='obrigatoria'), count(*) filter(where tipo_opcao='alternativa') into v_obrigatorias,v_alternativas
 from public.matriculas where aluno_id=auth.uid() and semestre=p_semestre and status='ativa';
 if v_obrigatorias<>4 or v_alternativas<>2 then raise exception 'Selecione exatamente quatro obrigatórias e duas alternativas antes de confirmar'; end if;
 insert into public.confirmacoes_matricula(aluno_id,semestre) values(auth.uid(),p_semestre) on conflict do nothing;
end $$;
create function public.cancelar_matricula(p_matricula_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 if public.papel_atual() is distinct from 'aluno' then raise exception 'Apenas alunos podem cancelar'; end if;
 if not exists(select 1 from public.matriculas m join public.periodos_matricula p on p.semestre=m.semestre where m.id=p_matricula_id and m.aluno_id=auth.uid() and m.status='ativa' and p.ativo and now() between p.inicio and p.fim) then raise exception 'Matrícula não encontrada ou período fechado'; end if;
 update public.matriculas set status='cancelada' where id=p_matricula_id;
 delete from public.confirmacoes_matricula where aluno_id=auth.uid() and semestre=(select semestre from public.matriculas where id=p_matricula_id);
 update public.outbox_cobrancas set status='cancelado' where matricula_id=p_matricula_id and status='pendente';
 insert into public.outbox_cobrancas(matricula_id,tipo_evento,payload)
 select m.id,'cancelamento',jsonb_build_object('evento','cancelamento','matricula_id',m.id,'aluno_id',m.aluno_id,'aluno_email',p.email,'disciplina_id',d.id,'codigo_disciplina',d.codigo,'disciplina',d.nome,'creditos',d.creditos,'semestre',m.semestre)
 from public.matriculas m join public.disciplinas d on d.id=m.disciplina_id join public.perfis p on p.id=m.aluno_id where m.id=p_matricula_id
 on conflict(matricula_id,tipo_evento) do nothing;
end $$;
create function public.notificar_cobrancas(p_matricula_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 if not exists(select 1 from public.matriculas where id=p_matricula_id and aluno_id=auth.uid() and status='ativa') then raise exception 'Matrícula inválida'; end if;
 insert into public.outbox_cobrancas(matricula_id,tipo_evento,payload)
 select m.id,'matricula',jsonb_build_object('evento','matricula','matricula_id',m.id,'aluno_id',m.aluno_id,'aluno_email',p.email,'disciplina_id',d.id,'codigo_disciplina',d.codigo,'disciplina',d.nome,'creditos',d.creditos,'semestre',m.semestre,'tipo_opcao',m.tipo_opcao)
 from public.matriculas m join public.disciplinas d on d.id=m.disciplina_id join public.perfis p on p.id=m.aluno_id where m.id=p_matricula_id;
end $$;
create function public.salvar_curriculo(p_curriculo_id uuid,p_curso_id uuid,p_semestre text,p_disciplinas jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_item jsonb;
begin
 if public.papel_atual() is distinct from 'secretaria' then raise exception 'Acesso restrito à secretaria'; end if;
 if p_curriculo_id is null then
  insert into public.curriculos(curso_id,semestre) values(p_curso_id,p_semestre) on conflict(curso_id,semestre) do update set semestre=excluded.semestre returning id into v_id;
 else
  update public.curriculos set curso_id=p_curso_id,semestre=p_semestre where id=p_curriculo_id returning id into v_id;
  if v_id is null then raise exception 'Currículo não encontrado'; end if;
 end if;
 delete from public.itens_curriculo where curriculo_id=v_id;
 for v_item in select * from jsonb_array_elements(p_disciplinas) loop
  if not exists(select 1 from public.disciplinas where id=(v_item->>'id')::uuid and semestre=p_semestre) then raise exception 'Todas as disciplinas devem pertencer ao semestre do currículo'; end if;
  insert into public.itens_curriculo(curriculo_id,disciplina_id,obrigatoria) values(v_id,(v_item->>'id')::uuid,coalesce((v_item->>'obrigatoria')::boolean,true));
 end loop;
 return v_id;
end $$;
create function public.encerrar_semestre(p_semestre text) returns void language plpgsql security definer set search_path=public as $$
declare v_fim timestamptz;
begin
 if public.papel_atual() is distinct from 'secretaria' then raise exception 'Acesso restrito à secretaria'; end if;
 select fim into v_fim from public.periodos_matricula where semestre=p_semestre and ativo for update;
 if not found then raise exception 'Não há período de matrícula aberto para este semestre'; end if;
 if now()<v_fim then raise exception 'O período de matrícula ainda não terminou'; end if;
 update public.periodos_matricula set ativo=false where semestre=p_semestre;
 update public.disciplinas d set status='cancelada' where d.semestre=p_semestre and (select count(*) from public.matriculas m where m.disciplina_id=d.id and m.status='ativa') < 3;
 insert into public.outbox_cobrancas(matricula_id,tipo_evento,payload)
 select m.id,'cancelamento',jsonb_build_object('evento','cancelamento','matricula_id',m.id,'aluno_id',m.aluno_id,'aluno_email',p.email,'disciplina_id',d.id,'codigo_disciplina',d.codigo,'disciplina',d.nome,'creditos',d.creditos,'semestre',m.semestre,'motivo','disciplina_cancelada')
 from public.matriculas m join public.disciplinas d on d.id=m.disciplina_id join public.perfis p on p.id=m.aluno_id
 where d.semestre=p_semestre and d.status='cancelada' and m.status='ativa' on conflict(matricula_id,tipo_evento) do nothing;
 update public.outbox_cobrancas o set status='cancelado' from public.matriculas m join public.disciplinas d on d.id=m.disciplina_id
 where o.matricula_id=m.id and d.semestre=p_semestre and d.status='cancelada' and m.status='ativa' and o.tipo_evento='matricula' and o.status='pendente';
 update public.matriculas m set status='cancelada' from public.disciplinas d where m.disciplina_id=d.id and d.semestre=p_semestre and d.status='cancelada' and m.status='ativa';
 update public.disciplinas set status='mantida' where semestre=p_semestre and status='aberta';
end $$;
create function public.abrir_periodo(p_semestre text,p_inicio timestamptz,p_fim timestamptz) returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid;
begin
 if public.papel_atual() is distinct from 'secretaria' then raise exception 'Acesso restrito à secretaria'; end if;
 if p_fim<=p_inicio then raise exception 'A data final deve ser posterior à inicial'; end if;
 update public.periodos_matricula set ativo=false where ativo;
 insert into public.periodos_matricula(semestre,inicio,fim,ativo) values(p_semestre,p_inicio,p_fim,true)
 on conflict(semestre) do update set inicio=excluded.inicio,fim=excluded.fim,ativo=true returning id into v_id;
 return v_id;
end $$;
create function public.reivindicar_eventos_cobranca(p_limite integer default 20)
returns table(id bigint,matricula_id uuid,payload jsonb)
language plpgsql security definer set search_path=public as $$
begin
 if auth.role() is distinct from 'service_role' then raise exception 'Acesso restrito ao serviço'; end if;
 return query
 with pendentes as (
  select o.id from public.outbox_cobrancas o where o.status='pendente' or (o.status='processando' and o.reivindicado_em<now()-interval '5 minutes') order by o.id
  limit greatest(1,least(p_limite,100)) for update skip locked
 ), reivindicados as (
  update public.outbox_cobrancas o set status='processando',tentativas=o.tentativas+1,reivindicado_em=now()
  from pendentes p where o.id=p.id returning o.id,o.matricula_id,o.payload
 ) select r.id,r.matricula_id,r.payload from reivindicados r;
end $$;
create function public.reprocessar_evento_cobranca(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
 if public.papel_atual() is distinct from 'secretaria' then raise exception 'Acesso restrito à secretaria'; end if;
 update public.outbox_cobrancas set status='pendente',erro=null where id=p_id and status='erro';
 if not found then raise exception 'Evento com erro não encontrado'; end if;
end $$;
revoke all on table public.cursos, public.perfis, public.periodos_matricula, public.disciplinas,
 public.curriculos, public.itens_curriculo, public.matriculas, public.outbox_cobrancas,
 public.confirmacoes_matricula from public, anon, authenticated;
grant select on table public.cursos, public.perfis, public.periodos_matricula, public.disciplinas,
 public.curriculos, public.itens_curriculo, public.matriculas, public.outbox_cobrancas,
 public.confirmacoes_matricula to authenticated;
revoke all on function public.papel_atual() from public, anon, authenticated, service_role;
revoke all on function public.solicitar_matricula(uuid,public.tipo_opcao,text), public.disciplinas_disponiveis(text), public.confirmar_matricula(text), public.cancelar_matricula(uuid), public.notificar_cobrancas(uuid), public.salvar_curriculo(uuid,uuid,text,jsonb), public.encerrar_semestre(text), public.abrir_periodo(text,timestamptz,timestamptz), public.reivindicar_eventos_cobranca(integer), public.reprocessar_evento_cobranca(bigint) from public, anon, authenticated, service_role;
grant execute on function public.papel_atual(), public.solicitar_matricula(uuid,public.tipo_opcao,text), public.disciplinas_disponiveis(text), public.confirmar_matricula(text), public.cancelar_matricula(uuid), public.notificar_cobrancas(uuid), public.salvar_curriculo(uuid,uuid,text,jsonb), public.encerrar_semestre(text), public.abrir_periodo(text,timestamptz,timestamptz), public.reprocessar_evento_cobranca(bigint) to authenticated;
grant execute on function public.reivindicar_eventos_cobranca(integer) to service_role;
commit;
