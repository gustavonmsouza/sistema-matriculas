export class Matricula {
  constructor({ id, alunoId, disciplinaId, tipoOpcao, semestre, situacao = 'ativa', criadaEm = new Date() }) {
    Object.assign(this, { id, alunoId, disciplinaId, tipoOpcao, semestre, situacao, criadaEm });
  }
}
