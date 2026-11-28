import { Usuario } from './usuario.js';
export class Aluno extends Usuario {
  constructor({ id, nome, email, cursoId }) { super({ id, perfil: 'aluno' }); this.nome = nome; this.email = email; this.cursoId = cursoId; }
}
