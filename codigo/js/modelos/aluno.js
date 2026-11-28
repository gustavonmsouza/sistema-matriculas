import { Usuario } from './usuario.js';
export class Aluno extends Usuario {
  constructor({ id, nome, email, cursoId, curso, cursos }) { super({ id, perfil: 'aluno', nome, email }); this.cursoId=cursoId;this.curso_id=cursoId;this.cursos=cursos??curso??null; }
}
