import { Usuario } from './usuario.js';
export class Professor extends Usuario {
  constructor({ id, nome, email, departamento }) { super({ id, perfil: 'professor' }); this.nome = nome; this.email = email; this.departamento = departamento; }
}
