export class PeriodoMatricula {
  constructor({ id, semestre, inicio, fim, ativo }) { Object.assign(this, { id, semestre, inicio, fim, ativo }); }
  estaAberto(agora = new Date()) { return this.ativo && agora >= new Date(this.inicio) && agora <= new Date(this.fim); }
}
