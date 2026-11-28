import { exigirSupabase } from '../configuracao/cliente-supabase.js';
import { Disciplina } from '../modelos/disciplina.js';
import { Matricula } from '../modelos/matricula.js';
import { PeriodoMatricula } from '../modelos/periodo-matricula.js';
export class ServicoMatricula {
  async listarDisciplinasDisponiveis(aluno, semestre) {
    const { data, error } = await exigirSupabase().rpc('disciplinas_disponiveis', { p_semestre: semestre });
    if (error) throw error; return data.map(row=>new Disciplina({...row,professor_nome:row.professor_nome,obrigatoria:row.obrigatoria,inscritos:Number(row.inscritos)}));
  }
  async listarMinhasMatriculas(semestre) {
    const { data, error } = await exigirSupabase().from('matriculas').select('id,aluno_id,disciplina_id,tipo_opcao,semestre,status,criada_em,disciplinas(id,nome,codigo,creditos)').eq('semestre', semestre).eq('status', 'ativa').order('tipo_opcao');
    if (error) throw error; return data.map(row=>new Matricula({id:row.id,aluno_id:row.aluno_id,disciplina_id:row.disciplina_id,tipo_opcao:row.tipo_opcao,semestre, status:row.status,criada_em:row.criada_em,disciplinas:row.disciplinas}));
  }
  async periodoAtual() {
    const { data, error } = await exigirSupabase().from('periodos_matricula').select('*').eq('ativo', true).order('inicio', { ascending: false }).limit(1).maybeSingle();
    if (error) throw error; return data?new PeriodoMatricula(data):null;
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
