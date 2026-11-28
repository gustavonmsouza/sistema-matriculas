export class ConfirmacaoMatricula {
  constructor({ alunoId, semestre, confirmadaEm = new Date() }) { Object.assign(this, { alunoId, semestre, confirmadaEm }); }
}
