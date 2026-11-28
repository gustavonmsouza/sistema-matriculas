-- Atualiza um banco já criado pelo schema.sql anterior.
alter table public.perfis add column if not exists email text;
update public.perfis p set email=u.email from auth.users u where u.id=p.id and p.email is null;
alter table public.perfis alter column email set not null;
alter table public.perfis add column if not exists departamento text;
create unique index if not exists perfis_email_unico on public.perfis(email);

drop policy if exists "manage courses" on public.cursos;
create policy "manage courses" on public.cursos for all to authenticated using (public.papel_atual()='secretaria') with check (public.papel_atual()='secretaria');

alter table public.outbox_cobrancas drop constraint if exists outbox_cobrancas_status_check;
alter table public.outbox_cobrancas drop constraint if exists outbox_cobrancas_matricula_id_key;
alter table public.outbox_cobrancas add column if not exists tipo_evento text not null default 'matricula';
alter table public.outbox_cobrancas add column if not exists tentativas integer not null default 0;
alter table public.outbox_cobrancas add column if not exists erro text;
alter table public.outbox_cobrancas add column if not exists reivindicado_em timestamptz;
alter table public.outbox_cobrancas add constraint outbox_evento_tipo_check check (tipo_evento in ('matricula','cancelamento'));
alter table public.outbox_cobrancas add constraint outbox_status_check check (status in ('pendente','processando','enviado','erro','cancelado'));
alter table public.outbox_cobrancas add constraint outbox_matricula_tipo_unico unique(matricula_id,tipo_evento);
update public.outbox_cobrancas o set payload=jsonb_build_object('evento',o.tipo_evento,'matricula_id',m.id,'aluno_id',m.aluno_id,'aluno_email',p.email,'disciplina_id',d.id,'codigo_disciplina',d.codigo,'disciplina',d.nome,'creditos',d.creditos,'semestre',m.semestre,'tipo_opcao',m.tipo_opcao)
from public.matriculas m join public.disciplinas d on d.id=m.disciplina_id join public.perfis p on p.id=m.aluno_id where m.id=o.matricula_id;
alter table public.outbox_cobrancas alter column status drop default;
alter table public.outbox_cobrancas alter column status set default 'pendente';

create table if not exists public.confirmacoes_matricula (
 aluno_id uuid not null references public.perfis(id) on delete cascade,
 semestre text not null, confirmada_em timestamptz not null default now(), primary key(aluno_id,semestre)
);
alter table public.confirmacoes_matricula enable row level security;
drop policy if exists "read own confirmations" on public.confirmacoes_matricula;
create policy "read own confirmations" on public.confirmacoes_matricula for select to authenticated using (aluno_id=auth.uid() or public.papel_atual()='secretaria');
create unique index if not exists uma_matricula_ativa_por_aluno_disciplina on public.matriculas(aluno_id,disciplina_id,semestre) where status='ativa';
with periodos_repetidos as (
 select id,row_number() over(order by inicio desc,id desc) as posicao from public.periodos_matricula where ativo
)
update public.periodos_matricula p set ativo=false from periodos_repetidos r where p.id=r.id and r.posicao>1;
create unique index if not exists um_periodo_ativo on public.periodos_matricula(ativo) where ativo;

create or replace function public.solicitar_matricula(p_disciplina_id uuid,p_tipo_opcao public.tipo_opcao,p_semestre text)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_qtd integer; v_total integer;
begin
 if public.papel_atual()<>'aluno' then raise exception 'Apenas alunos podem se matricular'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 if not exists(select 1 from public.periodos_matricula where semestre=p_semestre and ativo and now() between inicio and fim) then raise exception 'Período de matrícula fechado'; end if;
 if exists(select 1 from public.confirmacoes_matricula where aluno_id=auth.uid() and semestre=p_semestre) then raise exception 'Matrícula já confirmada. Cancele uma opção para reabrir.'; end if;
 perform 1 from public.disciplinas where id=p_disciplina_id and semestre=p_semestre and status='aberta' for update;
 if not found then raise exception 'Disciplina indisponível'; end if;
 if not exists(select 1 from public.perfis pf join public.curriculos c on c.curso_id=pf.curso_id and c.semestre=p_semestre join public.itens_curriculo i on i.curriculo_id=c.id and i.disciplina_id=p_disciplina_id where pf.id=auth.uid() and i.obrigatoria=(p_tipo_opcao='obrigatoria')) then raise exception 'A disciplina não corresponde ao seu currículo ou ao tipo de opção'; end if;
 select count(*) into v_qtd from public.matriculas where aluno_id=auth.uid() and semestre=p_semestre and status='ativa' and tipo_opcao=p_tipo_opcao;
 select count(*) into v_total from public.matriculas where aluno_id=auth.uid() and semestre=p_semestre and status='ativa';
 if p_tipo_opcao='obrigatoria' and v_qtd>=4 then raise exception 'Limite de quatro opções obrigatórias atingido'; end if;
 if p_tipo_opcao='alternativa' and v_qtd>=2 then raise exception 'Limite de duas alternativas atingido'; end if;
 if v_total>=6 then raise exception 'Limite total de seis opções atingido'; end if;
 if (select count(*) from public.matriculas where disciplina_id=p_disciplina_id and status='ativa')>=60 then raise exception 'Disciplina lotada (60 alunos)'; end if;
 insert into public.matriculas(aluno_id,disciplina_id,tipo_opcao,semestre) values(auth.uid(),p_disciplina_id,p_tipo_opcao,p_semestre) returning id into v_id;
 insert into public.outbox_cobrancas(matricula_id,tipo_evento,payload) select v_id,'matricula',jsonb_build_object('evento','matricula','matricula_id',v_id,'aluno_id',m.aluno_id,'aluno_email',p.email,'disciplina_id',d.id,'codigo_disciplina',d.codigo,'disciplina',d.nome,'creditos',d.creditos,'semestre',m.semestre,'tipo_opcao',m.tipo_opcao) from public.matriculas m join public.disciplinas d on d.id=m.disciplina_id join public.perfis p on p.id=m.aluno_id where m.id=v_id;
 return v_id;
end $$;

drop function if exists public.disciplinas_disponiveis(text);
create function public.disciplinas_disponiveis(p_semestre text)
returns table(id uuid,nome text,codigo text,creditos integer,professor_nome text,inscritos bigint,obrigatoria boolean)
language sql stable security definer set search_path=public as $$
 select d.id,d.nome,d.codigo,d.creditos,p.nome,(select count(*) from public.matriculas m where m.disciplina_id=d.id and m.status='ativa'),i.obrigatoria
 from public.perfis pf join public.curriculos c on c.curso_id=pf.curso_id and c.semestre=p_semestre join public.itens_curriculo i on i.curriculo_id=c.id
 join public.disciplinas d on d.id=i.disciplina_id and d.semestre=p_semestre and d.status='aberta' left join public.perfis p on p.id=d.professor_id
 where pf.id=auth.uid() and pf.papel='aluno' order by d.codigo
$$;

create function public.confirmar_matricula(p_semestre text) returns void language plpgsql security definer set search_path=public as $$
declare v_obrigatorias integer; v_alternativas integer;
begin
 if public.papel_atual()<>'aluno' then raise exception 'Apenas alunos podem confirmar'; end if;
 if not exists(select 1 from public.periodos_matricula where semestre=p_semestre and ativo and now() between inicio and fim) then raise exception 'Período de matrícula fechado'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 select count(*) filter(where tipo_opcao='obrigatoria'),count(*) filter(where tipo_opcao='alternativa') into v_obrigatorias,v_alternativas from public.matriculas where aluno_id=auth.uid() and semestre=p_semestre and status='ativa';
 if v_obrigatorias<>4 or v_alternativas<>2 then raise exception 'Selecione exatamente quatro obrigatórias e duas alternativas antes de confirmar'; end if;
 insert into public.confirmacoes_matricula(aluno_id,semestre) values(auth.uid(),p_semestre) on conflict do nothing;
end $$;

create or replace function public.cancelar_matricula(p_matricula_id uuid) returns void language plpgsql security definer set search_path=public as $$
declare v_semestre text;
begin
 if public.papel_atual()<>'aluno' then raise exception 'Apenas alunos podem cancelar'; end if;
 select m.semestre into v_semestre from public.matriculas m join public.periodos_matricula p on p.semestre=m.semestre where m.id=p_matricula_id and m.aluno_id=auth.uid() and m.status='ativa' and p.ativo and now() between p.inicio and p.fim for update;
 if not found then raise exception 'Matrícula não encontrada ou período fechado'; end if;
 update public.matriculas set status='cancelada' where id=p_matricula_id;
 delete from public.confirmacoes_matricula where aluno_id=auth.uid() and semestre=v_semestre;
 update public.outbox_cobrancas set status='cancelado' where matricula_id=p_matricula_id and status='pendente';
 insert into public.outbox_cobrancas(matricula_id,tipo_evento,payload) select m.id,'cancelamento',jsonb_build_object('evento','cancelamento','matricula_id',m.id,'aluno_id',m.aluno_id,'aluno_email',p.email,'disciplina_id',d.id,'codigo_disciplina',d.codigo,'disciplina',d.nome,'creditos',d.creditos,'semestre',m.semestre) from public.matriculas m join public.disciplinas d on d.id=m.disciplina_id join public.perfis p on p.id=m.aluno_id where m.id=p_matricula_id;
end $$;

drop function if exists public.salvar_curriculo(uuid,text,jsonb);
create function public.salvar_curriculo(p_curriculo_id uuid,p_curso_id uuid,p_semestre text,p_disciplinas jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_item jsonb;
begin
 if public.papel_atual()<>'secretaria' then raise exception 'Acesso restrito à secretaria'; end if;
 if p_curriculo_id is null then insert into public.curriculos(curso_id,semestre) values(p_curso_id,p_semestre) on conflict(curso_id,semestre) do update set semestre=excluded.semestre returning id into v_id;
 else update public.curriculos set curso_id=p_curso_id,semestre=p_semestre where id=p_curriculo_id returning id into v_id; if v_id is null then raise exception 'Currículo não encontrado'; end if; end if;
 delete from public.itens_curriculo where curriculo_id=v_id;
 for v_item in select * from jsonb_array_elements(p_disciplinas) loop
  if not exists(select 1 from public.disciplinas where id=(v_item->>'id')::uuid and semestre=p_semestre) then raise exception 'Todas as disciplinas devem pertencer ao semestre do currículo'; end if;
  insert into public.itens_curriculo(curriculo_id,disciplina_id,obrigatoria) values(v_id,(v_item->>'id')::uuid,coalesce((v_item->>'obrigatoria')::boolean,true));
 end loop;
 return v_id;
end $$;

create or replace function public.notificar_cobrancas(p_matricula_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 if not exists(select 1 from public.matriculas where id=p_matricula_id and aluno_id=auth.uid() and status='ativa') then raise exception 'Matrícula inválida'; end if;
 insert into public.outbox_cobrancas(matricula_id,tipo_evento,payload) select m.id,'matricula',jsonb_build_object('evento','matricula','matricula_id',m.id,'aluno_id',m.aluno_id,'aluno_email',p.email,'disciplina_id',d.id,'codigo_disciplina',d.codigo,'disciplina',d.nome,'creditos',d.creditos,'semestre',m.semestre,'tipo_opcao',m.tipo_opcao) from public.matriculas m join public.disciplinas d on d.id=m.disciplina_id join public.perfis p on p.id=m.aluno_id where m.id=p_matricula_id on conflict(matricula_id,tipo_evento) do nothing;
end $$;

create or replace function public.encerrar_semestre(p_semestre text) returns void language plpgsql security definer set search_path=public as $$
begin
 if public.papel_atual()<>'secretaria' then raise exception 'Acesso restrito à secretaria'; end if;
 update public.periodos_matricula set ativo=false where semestre=p_semestre;
 update public.disciplinas d set status='cancelada' where d.semestre=p_semestre and (select count(*) from public.matriculas m where m.disciplina_id=d.id and m.status='ativa')<3;
 insert into public.outbox_cobrancas(matricula_id,tipo_evento,payload)
 select m.id,'cancelamento',jsonb_build_object('evento','cancelamento','matricula_id',m.id,'aluno_id',m.aluno_id,'aluno_email',p.email,'disciplina_id',d.id,'codigo_disciplina',d.codigo,'disciplina',d.nome,'creditos',d.creditos,'semestre',m.semestre,'motivo','disciplina_cancelada')
 from public.matriculas m join public.disciplinas d on d.id=m.disciplina_id join public.perfis p on p.id=m.aluno_id where d.semestre=p_semestre and d.status='cancelada' and m.status='ativa' on conflict(matricula_id,tipo_evento) do nothing;
 update public.outbox_cobrancas o set status='cancelado' from public.matriculas m join public.disciplinas d on d.id=m.disciplina_id where o.matricula_id=m.id and d.semestre=p_semestre and d.status='cancelada' and m.status='ativa' and o.tipo_evento='matricula' and o.status='pendente';
 update public.matriculas m set status='cancelada' from public.disciplinas d where m.disciplina_id=d.id and d.semestre=p_semestre and d.status='cancelada' and m.status='ativa';
 update public.disciplinas set status='mantida' where semestre=p_semestre and status='aberta';
end $$;

create function public.reivindicar_eventos_cobranca(p_limite integer default 20) returns table(id bigint,matricula_id uuid,payload jsonb) language plpgsql security definer set search_path=public as $$
begin
 if auth.role()<>'service_role' then raise exception 'Acesso restrito ao serviço'; end if;
 return query with pendentes as (select o.id from public.outbox_cobrancas o where o.status='pendente' or (o.status='processando' and o.reivindicado_em<now()-interval '5 minutes') order by o.id limit greatest(1,least(p_limite,100)) for update skip locked),
 reivindicados as (update public.outbox_cobrancas o set status='processando',tentativas=o.tentativas+1,reivindicado_em=now() from pendentes p where o.id=p.id returning o.id,o.matricula_id,o.payload)
 select r.id,r.matricula_id,r.payload from reivindicados r;
end $$;
create function public.reprocessar_evento_cobranca(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
 if public.papel_atual()<>'secretaria' then raise exception 'Acesso restrito à secretaria'; end if;
 update public.outbox_cobrancas set status='pendente',erro=null where id=p_id and status='erro';
 if not found then raise exception 'Evento com erro não encontrado'; end if;
end $$;

grant execute on function public.confirmar_matricula(text) to authenticated;
grant execute on function public.reivindicar_eventos_cobranca(integer) to service_role;
grant execute on function public.reprocessar_evento_cobranca(bigint) to authenticated;
grant execute on function public.salvar_curriculo(uuid,uuid,text,jsonb) to authenticated;
