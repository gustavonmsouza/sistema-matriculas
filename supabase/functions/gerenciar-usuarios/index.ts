import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (request.method !== 'POST') return json({ error: 'Método não permitido.' }, 405);
  const url = Deno.env.get('SUPABASE_URL');
  const publishableKeys = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? '{}');
  const secretKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
  const anon = publishableKeys.default ?? Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = secretKeys.default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anon || !serviceKey) return json({ error: 'As chaves do Supabase não estão disponíveis nesta Edge Function.' }, 500);
  const authHeader = request.headers.get('Authorization');
  if (!authHeader) return json({ error: 'Sessão ausente.' }, 401);
  const caller = createClient(url, anon, { auth: { autoRefreshToken: false, persistSession: false }, global: { headers: { Authorization: authHeader } } });
  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: { user }, error: authError } = await caller.auth.getUser();
  if (authError || !user) return json({ error: 'Sessão inválida.' }, 401);
  const { data: profile } = await admin.from('perfis').select('papel').eq('id', user.id).single();
  if (profile?.papel !== 'secretaria') return json({ error: 'Acesso restrito à secretaria.' }, 403);

  try {
    const body = await request.json();
    if (body.acao === 'salvar') {
      const p = body.perfil ?? {};
      if (!['aluno', 'professor'].includes(p.papel) || !p.nome?.trim() || !p.email?.trim()) return json({ error: 'Informe nome, e-mail e perfil de aluno ou professor.' }, 400);
      if (p.papel === 'aluno' && !p.curso_id) return json({ error: 'Alunos precisam estar associados a um curso.' }, 400);
      if (!p.id && (typeof p.senha !== 'string' || p.senha.length < 8)) return json({ error: 'A senha inicial deve ter pelo menos oito caracteres.' }, 400);
      let id = p.id as string | undefined;
      let email = p.email.trim();
      if (id) {
        const { data: existing } = await admin.from('perfis').select('papel,email').eq('id', id).single();
        if (existing?.papel === 'secretaria') return json({ error: 'Contas de secretaria só podem ser administradas diretamente pelo responsável do projeto.' }, 403);
        if (existing) email = existing.email;
      }
      if (!id) {
        const { data, error } = await admin.auth.admin.createUser({ email: p.email, password: p.senha, email_confirm: true, user_metadata: { nome: p.nome } });
        if (error) throw error;
        id = data.user.id;
      }
      const { error } = await admin.from('perfis').upsert({ id, nome: p.nome.trim(), email, papel: p.papel, curso_id: p.papel === 'aluno' ? p.curso_id || null : null, departamento: p.papel === 'professor' ? p.departamento?.trim() || null : null });
      if (error) {
        if (!p.id && id) await admin.auth.admin.deleteUser(id);
        throw error;
      }
      return json({ id });
    }
    if (body.acao === 'remover') {
      if (body.id === user.id) return json({ error: 'Não é possível remover a própria conta.' }, 400);
      const { data: target } = await admin.from('perfis').select('papel').eq('id', body.id).single();
      if (!target || target.papel === 'secretaria') return json({ error: 'Conta não encontrada ou protegida.' }, 400);
      const { error } = await admin.auth.admin.deleteUser(body.id);
      if (error) throw error;
      return json({ ok: true });
    }
    return json({ error: 'Ação desconhecida.' }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Erro inesperado.' }, 400);
  }
});
