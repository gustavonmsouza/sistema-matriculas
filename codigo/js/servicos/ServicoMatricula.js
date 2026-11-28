import { exigirSupabase } from '../configuracao/cliente-supabase.js';
export class ServicoMatricula {
  async listarDisciplinasDisponiveis(aluno, semestre) {
    const { data, error } = await exigirSupabase().rpc('disciplinas_disponiveis', { p_semestre: semestre });
    if (error) throw error; return data;
  }
  async listarMinhasMatriculas(semestre) {
    const { data, error } = await exigirSupabase().from('matriculas').select('id,tipo_opcao,disciplinas(id,nome,codigo,creditos)').eq('semestre', semestre).eq('status', 'ativa').order('tipo_opcao');
    if (error) throw error; return data;
  }
  async periodoAtual() {
    const { data, error } = await exigirSupabase().from('periodos_matricula').select('*').eq('ativo', true).order('inicio', { ascending: false }).limit(1).maybeSingle();
    if (error) throw error; return data;
  }
  async solicitarMatricula(disciplinaId, tipoOpcao, semestre) {
    const { data, error } = await exigirSupabase().rpc('solicitar_matricula', { p_disciplina_id: disciplinaId, p_tipo_opcao: tipoOpcao, p_semestre: semestre });
    if (error) throw error;
    return data;
  }
  async cancelarMatricula(matriculaId) {
    const { error } = await exigirSupabase().rpc('cancelar_matricula', { p_matricula_id: matriculaId });
    if (error) throw error;
  }
  async confirmarMatricula(semestre) {
    const { error }=await exigirSupabase().rpc('confirmar_matricula',{p_semestre:semestre});if(error)throw error;
  }
}
