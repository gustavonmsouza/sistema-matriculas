import { exigirSupabase } from '../configuracao/cliente-supabase.js';
import { Aluno } from '../modelos/aluno.js';
import { Professor } from '../modelos/professor.js';
import { Secretaria } from '../modelos/secretaria.js';

function modeloPerfil(d){
  if(d.papel==='aluno')return new Aluno({id:d.id,nome:d.nome,email:d.email,cursoId:d.curso_id,curso:d.cursos});
  if(d.papel==='professor')return new Professor(d);
  return new Secretaria(d);
}
export class ServicoAutenticacao {
  async entrar(email, senha) {
    const db = exigirSupabase();
    const { data, error } = await db.auth.signInWithPassword({ email, password: senha });
    if (error) throw error;
    const { data: perfil, error: erroPerfil } = await db.from('perfis').select('nome,papel,curso_id,departamento').eq('id', data.user.id).single();
    if (erroPerfil) throw erroPerfil;
    return { ...data, perfil: modeloPerfil({id:data.user.id,email:data.user.email,...perfil}) };
  }
  async sair() { const { error } = await exigirSupabase().auth.signOut(); if (error) throw error; }
  async exigirPerfil(papeis = []) {
    const db = exigirSupabase();
    const { data: { user } } = await db.auth.getUser();
    if (!user) throw new Error('Entre para acessar esta área.');
    const { data, error } = await db.from('perfis').select('id,nome,email,papel,curso_id,departamento').eq('id', user.id).single();
    if (error) throw error;
    if (papeis.length && !papeis.includes(data.papel)) throw new Error('Seu perfil não tem acesso a esta área.');
    return modeloPerfil(data);
  }
}
