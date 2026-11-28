export class ItemCurriculo {
  constructor({ curriculoId, curriculo_id = curriculoId, disciplinaId, disciplina_id = disciplinaId, obrigatoria = true, disciplinas = null }) {
    Object.assign(this, { curriculoId: curriculo_id, curriculo_id, disciplinaId: disciplina_id, disciplina_id, obrigatoria, disciplinas });
  }
}
