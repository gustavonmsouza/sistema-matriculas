export class ServicoMatricula {
  async listarDisciplinasDisponiveis(aluno, semestre) {
    // PENDENTE: consultar opções no período de matrícula.
    throw new Error('Consulta ainda não implementada.');
  }
  async solicitarMatricula(aluno, disciplina, tipoOpcao, semestre) {
    // PENDENTE: aplicar limites 4+2 e 60 vagas, persistir e notificar cobranças.
    throw new Error('Solicitação ainda não implementada.');
  }
  async cancelarMatricula(matricula) {
    // PENDENTE: permitir cancelamento durante o período.
    throw new Error('Cancelamento ainda não implementado.');
  }
  async encerrarPeriodo(semestre) {
    // PENDENTE: manter disciplinas com >=3 inscritos e cancelar as demais.
    throw new Error('Encerramento ainda não implementado.');
  }
}
