import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const path = resolve(process.cwd(), '.env.local');
let source;
try {
  source = readFileSync(path, 'utf8');
} catch {
  console.error('Arquivo .env.local não encontrado. Copie .env.example para .env.local e preencha as variáveis públicas do Supabase.');
  process.exit(1);
}

const values = new Map();
for (const line of source.split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const separator = trimmed.indexOf('=');
  if (separator < 0) continue;
  const key = trimmed.slice(0, separator).trim();
  const raw = trimmed.slice(separator + 1).trim();
  values.set(key, raw.replace(/^(?:"([\s\S]*)"|'([\s\S]*)')$/, (_, doubleQuoted, singleQuoted) => doubleQuoted ?? singleQuoted));
}

const url = values.get('VITE_SUPABASE_URL');
const publicKey = values.get('VITE_SUPABASE_ANON_KEY');
const missing = [];
if (!url) missing.push('VITE_SUPABASE_URL');
if (!publicKey) missing.push('VITE_SUPABASE_ANON_KEY');
if (missing.length) {
  console.error(`Preencha no .env.local: ${missing.join(', ')}.`);
  process.exit(1);
}

try {
  const parsed = new URL(url);
  if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error();
} catch {
  console.error('VITE_SUPABASE_URL precisa ser uma URL HTTP ou HTTPS válida.');
  process.exit(1);
}

let legacyRole = null;
try {
  const payload = publicKey.split('.')[1];
  if (payload) legacyRole = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')).role;
} catch {
  // Chaves publishable atuais não são JWTs; isso é esperado.
}
if (publicKey.startsWith('sb_secret_') || publicKey.includes('service_role') || legacyRole === 'service_role') {
  console.error('VITE_SUPABASE_ANON_KEY não pode conter uma chave secreta/service_role.');
  process.exit(1);
}

console.log('Configuração pública do Supabase encontrada. O acesso ao banco ainda depende de schema, usuário e políticas válidos.');
