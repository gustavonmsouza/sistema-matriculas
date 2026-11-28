export class Disciplina {
  constructor({ id, codigo, nome, creditos, professorId = null, semestre, status = 'aberta' }) {
    Object.assign(this, { id, codigo, nome, creditos, professorId, semestre, status });
  }
}
