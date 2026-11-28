export class Curriculo {
  constructor({ id, cursoId, semestre, disciplinas = [] }) { Object.assign(this, { id, cursoId, semestre, disciplinas }); }
}
