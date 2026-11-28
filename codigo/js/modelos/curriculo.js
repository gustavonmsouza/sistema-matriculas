export class Curriculo {
  constructor({ id, cursoId, curso_id = cursoId, semestre, disciplinas = [], cursos = null, itens_curriculo = disciplinas }) { Object.assign(this, { id, cursoId: curso_id, curso_id, semestre, disciplinas: itens_curriculo, itens_curriculo, cursos }); }
}
