import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (request) => {
  if (request.method !== 'POST') return Response.json({ error: 'Método não permitido.' }, { status: 405 });
  const secret = Deno.env.get('CRON_SECRET');
  if (!secret || request.headers.get('Authorization') !== `Bearer ${secret}`) return Response.json({ error: 'Não autorizado.' }, { status: 401 });
  const endpoint = Deno.env.get('COBRANCAS_ENDPOINT'), token = Deno.env.get('COBRANCAS_TOKEN');
  if (!endpoint || !token) return Response.json({ error: 'Configure COBRANCAS_ENDPOINT e COBRANCAS_TOKEN.' }, { status: 503 });
  const url = Deno.env.get('SUPABASE_URL');
  const secretKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
  const serviceKey = secretKeys.default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) return Response.json({ error: 'A chave secreta do Supabase não está disponível.' }, { status: 500 });
  const db = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: events, error } = await db.rpc('reivindicar_eventos_cobranca', { p_limite: 20 });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  let sent = 0, failed = 0;
  for (const event of events ?? []) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'Idempotency-Key': String(event.id) },
        body: JSON.stringify(event.payload),
      });
      if (!response.ok) throw new Error(`Sistema de cobranças respondeu HTTP ${response.status}`);
      const { error: updateError } = await db.from('outbox_cobrancas').update({ status: 'enviado', erro: null }).eq('id', event.id);
      if (updateError) throw updateError;
      sent++;
    } catch (cause) {
      await db.from('outbox_cobrancas').update({ status: 'erro', erro: cause instanceof Error ? cause.message.slice(0, 1000) : 'Falha no envio' }).eq('id', event.id);
      failed++;
    }
  }
  return Response.json({ claimed: events?.length ?? 0, sent, failed });
});
