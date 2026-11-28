export class EventoCobranca {
  constructor({ id, matriculaId, tipoEvento, payload, status = 'pendente', tentativas = 0, erro = null, criadaEm = new Date() }) {
    Object.assign(this, { id, matriculaId, tipoEvento, payload, status, tentativas, erro, criadaEm });
  }
}
