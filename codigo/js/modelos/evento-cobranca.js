export class EventoCobranca {
  constructor({ id, matriculaId, matricula_id = matriculaId, tipoEvento, tipo_evento = tipoEvento, payload, status = 'pendente', tentativas = 0, erro = null, criadaEm = new Date(), criada_em = criadaEm }) {
    Object.assign(this, { id, matriculaId:matricula_id, matricula_id, tipoEvento:tipo_evento, tipo_evento, payload, status, tentativas, erro, criadaEm:criada_em, criada_em });
  }
}
