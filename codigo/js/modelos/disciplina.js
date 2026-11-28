export class Disciplina {
  constructor({ id, codigo, nome, creditos, professorId = null, professor_id = professorId, professorNome = null, professor_nome = professorNome, inscritos = 0, obrigatoria = null, semestre, status = 'aberta' }) {
    Object.assign(this, { id, codigo, nome, creditos, professorId: professor_id, professor_id, professorNome: professor_nome, professor_nome, inscritos, obrigatoria, semestre, status });
  }
}
