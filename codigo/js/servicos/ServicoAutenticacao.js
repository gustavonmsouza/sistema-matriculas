import { exigirSupabase } from '../configuracao/cliente-supabase.js';
export class ServicoAutenticacao {
  async entrar(email, senha) {
    const db = exigirSupabase();
    const { data, error } = await db.auth.signInWithPassword({ email, password: senha });
    if (error) throw error;
    const { data: perfil, error: erroPerfil } = await db.from('perfis').select('nome, papel').eq('id', data.user.id).single();
    if (erroPerfil) throw erroPerfil;
    return { ...data, perfil };
  }
  async sair() { const { error } = await exigirSupabase().auth.signOut(); if (error) throw error; }
  async exigirPerfil(papeis = []) {
    const db = exigirSupabase();
    const { data: { user } } = await db.auth.getUser();
    if (!user) throw new Error('Entre para acessar esta área.');
    const { data, error } = await db.from('perfis').select('id, nome, papel, curso_id').eq('id', user.id).single();
    if (error) throw error;
    if (papeis.length && !papeis.includes(data.papel)) throw new Error('Seu perfil não tem acesso a esta área.');
    return data;
  }
}
