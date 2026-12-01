-- Endurece a validação de perfil nas funções SECURITY DEFINER.
-- Em SQL, NULL <> 'papel' resulta em NULL (não em TRUE), então uma conta
-- autenticada sem perfil poderia passar por essas verificações.
begin;

create or replace function public.solicitar_matricula(p_disciplina_id uuid,p_tipo_opcao public.tipo_opcao,p_semestre text)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_qtd integer; v_total integer;
begin
 if public.papel_atual() is distinct from 'aluno' then raise exception 'Apenas alunos podem se matricular'; end if;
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

create or replace function public.confirmar_matricula(p_semestre text) returns void language plpgsql security definer set search_path=public as $$
declare v_obrigatorias integer; v_alternativas integer;
begin
 if public.papel_atual() is distinct from 'aluno' then raise exception 'Apenas alunos podem confirmar'; end if;
 if not exists(select 1 from public.periodos_matricula where semestre=p_semestre and ativo and now() between inicio and fim) then raise exception 'Período de matrícula fechado'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 select count(*) filter(where tipo_opcao='obrigatoria'),count(*) filter(where tipo_opcao='alternativa') into v_obrigatorias,v_alternativas from public.matriculas where aluno_id=auth.uid() and semestre=p_semestre and status='ativa';
 if v_obrigatorias<>4 or v_alternativas<>2 then raise exception 'Selecione exatamente quatro obrigatórias e duas alternativas antes de confirmar'; end if;
 insert into public.confirmacoes_matricula(aluno_id,semestre) values(auth.uid(),p_semestre) on conflict do nothing;
end $$;

create or replace function public.cancelar_matricula(p_matricula_id uuid) returns void language plpgsql security definer set search_path=public as $$
declare v_semestre text;
begin
 if public.papel_atual() is distinct from 'aluno' then raise exception 'Apenas alunos podem cancelar'; end if;
 select m.semestre into v_semestre from public.matriculas m join public.periodos_matricula p on p.semestre=m.semestre where m.id=p_matricula_id and m.aluno_id=auth.uid() and m.status='ativa' and p.ativo and now() between p.inicio and p.fim for update;
 if not found then raise exception 'Matrícula não encontrada ou período fechado'; end if;
 update public.matriculas set status='cancelada' where id=p_matricula_id;
 delete from public.confirmacoes_matricula where aluno_id=auth.uid() and semestre=v_semestre;
 update public.outbox_cobrancas set status='cancelado' where matricula_id=p_matricula_id and status='pendente';
 insert into public.outbox_cobrancas(matricula_id,tipo_evento,payload) select m.id,'cancelamento',jsonb_build_object('evento','cancelamento','matricula_id',m.id,'aluno_id',m.aluno_id,'aluno_email',p.email,'disciplina_id',d.id,'codigo_disciplina',d.codigo,'disciplina',d.nome,'creditos',d.creditos,'semestre',m.semestre) from public.matriculas m join public.disciplinas d on d.id=m.disciplina_id join public.perfis p on p.id=m.aluno_id where m.id=p_matricula_id on conflict(matricula_id,tipo_evento) do nothing;
end $$;

create or replace function public.salvar_curriculo(p_curriculo_id uuid,p_curso_id uuid,p_semestre text,p_disciplinas jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_item jsonb;
begin
 if public.papel_atual() is distinct from 'secretaria' then raise exception 'Acesso restrito à secretaria'; end if;
 if p_curriculo_id is null then insert into public.curriculos(curso_id,semestre) values(p_curso_id,p_semestre) on conflict(curso_id,semestre) do update set semestre=excluded.semestre returning id into v_id;
 else update public.curriculos set curso_id=p_curso_id,semestre=p_semestre where id=p_curriculo_id returning id into v_id; if v_id is null then raise exception 'Currículo não encontrado'; end if; end if;
 delete from public.itens_curriculo where curriculo_id=v_id;
 for v_item in select * from jsonb_array_elements(p_disciplinas) loop
  if not exists(select 1 from public.disciplinas where id=(v_item->>'id')::uuid and semestre=p_semestre) then raise exception 'Todas as disciplinas devem pertencer ao semestre do currículo'; end if;
  insert into public.itens_curriculo(curriculo_id,disciplina_id,obrigatoria) values(v_id,(v_item->>'id')::uuid,coalesce((v_item->>'obrigatoria')::boolean,true));
 end loop;
 return v_id;
end $$;

create or replace function public.encerrar_semestre(p_semestre text) returns void language plpgsql security definer set search_path=public as $$
declare v_fim timestamptz;
begin
 if public.papel_atual() is distinct from 'secretaria' then raise exception 'Acesso restrito à secretaria'; end if;
 select fim into v_fim from public.periodos_matricula where semestre=p_semestre and ativo for update;
 if not found then raise exception 'Não há período de matrícula aberto para este semestre'; end if;
 if now()<v_fim then raise exception 'O período de matrícula ainda não terminou'; end if;
 update public.periodos_matricula set ativo=false where semestre=p_semestre;
 update public.disciplinas d set status='cancelada' where d.semestre=p_semestre and (select count(*) from public.matriculas m where m.disciplina_id=d.id and m.status='ativa')<3;
 insert into public.outbox_cobrancas(matricula_id,tipo_evento,payload) select m.id,'cancelamento',jsonb_build_object('evento','cancelamento','matricula_id',m.id,'aluno_id',m.aluno_id,'aluno_email',p.email,'disciplina_id',d.id,'codigo_disciplina',d.codigo,'disciplina',d.nome,'creditos',d.creditos,'semestre',m.semestre,'motivo','disciplina_cancelada') from public.matriculas m join public.disciplinas d on d.id=m.disciplina_id join public.perfis p on p.id=m.aluno_id where d.semestre=p_semestre and d.status='cancelada' and m.status='ativa' on conflict(matricula_id,tipo_evento) do nothing;
 update public.outbox_cobrancas o set status='cancelado' from public.matriculas m join public.disciplinas d on d.id=m.disciplina_id where o.matricula_id=m.id and d.semestre=p_semestre and d.status='cancelada' and m.status='ativa' and o.tipo_evento='matricula' and o.status='pendente';
 update public.matriculas m set status='cancelada' from public.disciplinas d where m.disciplina_id=d.id and d.semestre=p_semestre and d.status='cancelada' and m.status='ativa';
 update public.disciplinas set status='mantida' where semestre=p_semestre and status='aberta';
end $$;

create or replace function public.reprocessar_evento_cobranca(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
 if public.papel_atual() is distinct from 'secretaria' then raise exception 'Acesso restrito à secretaria'; end if;
 update public.outbox_cobrancas set status='pendente',erro=null where id=p_id and status='erro';
 if not found then raise exception 'Evento com erro não encontrado'; end if;
end $$;

commit;
