import { exigirSupabase } from '../configuracao/cliente-supabase.js';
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
    const { data, error } = await exigirSupabase().from('curriculos').select('id,semestre,cursos(id,nome),itens_curriculo(disciplinas(id,codigo,nome,creditos))').order('semestre', { ascending: false });
    if (error) throw error; return data;
  }
  async listarCursos() { const { data, error } = await exigirSupabase().from('cursos').select('id,nome,creditos').order('nome'); if (error) throw error; return data; }
  async listarProfessores() { const { data, error } = await exigirSupabase().from('perfis').select('id,nome').eq('papel','professor').order('nome'); if (error) throw error; return data; }
  async listarDisciplinas() { const { data, error } = await exigirSupabase().from('disciplinas').select('id,codigo,nome,semestre').order('codigo'); if (error) throw error; return data; }
  async salvarCurriculo({ cursoId, semestre, disciplinas }) {
    const { data, error } = await exigirSupabase().rpc('salvar_curriculo', { p_curso_id: cursoId, p_semestre: semestre, p_disciplinas: disciplinas });
    if (error) throw error; return data;
  }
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
