-- Execute depois de criar a conta da secretaria em Supabase > Authentication > Users.
-- Substitua o e-mail abaixo. O usuário precisa usar login por e-mail e senha.
do $$
declare
  conta auth.users%rowtype;
  email_secretaria text := 'secretaria@universidade.edu';
begin
  select * into conta from auth.users where lower(email)=lower(email_secretaria) limit 1;
  if conta.id is null then
    raise exception 'Crie primeiro em Authentication a conta %.', email_secretaria;
  end if;

  insert into public.perfis(id,nome,email,papel)
  values(conta.id,'Secretaria',conta.email,'secretaria'::public.papel_usuario)
  on conflict(id) do update set nome=excluded.nome,email=excluded.email,papel=excluded.papel;
end $$;
