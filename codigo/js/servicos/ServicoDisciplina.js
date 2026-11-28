import { exigirSupabase } from '../configuracao/cliente-supabase.js';
import { Aluno } from '../modelos/aluno.js';
import { Curso } from '../modelos/curso.js';
import { Curriculo } from '../modelos/curriculo.js';
import { Disciplina } from '../modelos/disciplina.js';
import { EventoCobranca } from '../modelos/evento-cobranca.js';
import { ItemCurriculo } from '../modelos/item-curriculo.js';
import { Professor } from '../modelos/professor.js';
import { Secretaria } from '../modelos/secretaria.js';
export class ServicoDisciplina {
  async listarMinhasTurmas(semestre) {
    const { data, error } = await exigirSupabase().from('disciplinas').select('id,nome,codigo,creditos,matriculas(id,perfis:perfis!matriculas_aluno_id_fkey(id,nome,email))').eq('semestre', semestre).order('codigo');
    if (error) throw error; return data;
  }
  async listarAlunos(disciplinaId) {
    const { data, error } = await exigirSupabase().from('matriculas').select('perfis:perfis!matriculas_aluno_id_fkey(id,nome,email)').eq('disciplina_id', disciplinaId).eq('status', 'ativa').order('criada_em');
    if (error) throw error; return data.map(x => x.perfis);
  }
  async listarCurriculos() {
    const { data, error } = await exigirSupabase().from('curriculos').select('id,semestre,curso_id,cursos(id,nome),itens_curriculo(disciplina_id,obrigatoria,disciplinas(id,codigo,nome,creditos))').order('semestre', { ascending: false });
    if (error) throw error; return data.map(c=>new Curriculo({...c,itens_curriculo:c.itens_curriculo.map(i=>new ItemCurriculo(i))}));
  }
  async listarCursos() { const { data, error } = await exigirSupabase().from('cursos').select('id,nome,creditos').order('nome'); if (error) throw error; return data.map(x=>new Curso(x)); }
  async listarProfessores() { const { data, error } = await exigirSupabase().from('perfis').select('id,nome,email,departamento').eq('papel','professor').order('nome'); if (error) throw error; return data.map(x=>new Professor(x)); }
  async listarDisciplinas() { const { data, error } = await exigirSupabase().from('disciplinas').select('id,codigo,nome,creditos,professor_id,semestre,status').order('codigo'); if (error) throw error; return data.map(x=>new Disciplina(x)); }
  async salvarCurso(curso) {
    const db=exigirSupabase(), { data, error }=await db.from('cursos').upsert(curso).select().single();
    if(error)throw error;return data;
  }
  async removerCurso(id) { const { error }=await exigirSupabase().from('cursos').delete().eq('id',id);if(error)throw error; }
  async salvarDisciplina(disciplina) {
    const db=exigirSupabase(), { data,error }=await db.from('disciplinas').upsert(disciplina).select().single();
    if(error)throw error;return data;
  }
  async removerDisciplina(id) { const { error }=await exigirSupabase().from('disciplinas').delete().eq('id',id);if(error)throw error; }
  async salvarPerfil(perfil) {
    const { data,error }=await exigirSupabase().functions.invoke('gerenciar-usuarios',{body:{acao:'salvar',perfil}});
    if(error)throw error;return data;
  }
  async removerPerfil(id) {
    const { data,error }=await exigirSupabase().functions.invoke('gerenciar-usuarios',{body:{acao:'remover',id}});
    if(error)throw error;return data;
  }
  async listarPerfis() {
    const { data,error }=await exigirSupabase().from('perfis').select('id,nome,email,papel,curso_id,departamento,criado_em,cursos(id,nome)').order('nome');
    if(error)throw error;return data.map(p=>p.papel==='aluno'?new Aluno({id:p.id,nome:p.nome,email:p.email,cursoId:p.curso_id,cursos:p.cursos}):p.papel==='professor'?new Professor(p):new Secretaria(p));
  }
  async listarEventosCobranca() { const { data,error }=await exigirSupabase().from('outbox_cobrancas').select('id,matricula_id,tipo_evento,payload,status,tentativas,erro,criada_em').order('criada_em',{ascending:false}).limit(50);if(error)throw error;return data.map(x=>new EventoCobranca(x)); }
  async reenviarEventoCobranca(id) { const { error }=await exigirSupabase().rpc('reprocessar_evento_cobranca',{p_id:id});if(error)throw error; }
  async salvarCurriculo({ id = null, cursoId, semestre, disciplinas }) {
    const { data, error } = await exigirSupabase().rpc('salvar_curriculo', { p_curriculo_id:id, p_curso_id: cursoId, p_semestre: semestre, p_disciplinas: disciplinas });
    if (error) throw error; return data;
  }
  async removerCurriculo(id) { const { error }=await exigirSupabase().from('curriculos').delete().eq('id',id);if(error)throw error; }
  async criarDisciplina({ codigo, nome, creditos, professorId, semestre }) {
    const { data, error } = await exigirSupabase().from('disciplinas').insert({ codigo, nome, creditos, professor_id: professorId || null, semestre }).select().single();
    if (error) throw error; return data;
  }
  async criarPeriodo({ semestre, inicio, fim }) {
    const { data, error } = await exigirSupabase().rpc('abrir_periodo', { p_semestre: semestre, p_inicio: inicio, p_fim: fim });
    if (error) throw error; return data;
  }
  async encerrarSemestre(semestre) { const { error } = await exigirSupabase().rpc('encerrar_semestre', { p_semestre: semestre }); if (error) throw error; }
}
