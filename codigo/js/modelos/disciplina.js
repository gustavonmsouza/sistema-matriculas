export class Disciplina {
  constructor({ nome, professor = null, alunos = [] }) {
    this.nome = nome; this.professor = professor; this.alunos = alunos;
  }
}
