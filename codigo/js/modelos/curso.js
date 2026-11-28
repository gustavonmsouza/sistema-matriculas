export class Curso {
  constructor({ nome, creditos, disciplinas = [] }) {
    this.nome = nome; this.creditos = creditos; this.disciplinas = disciplinas;
  }
}
