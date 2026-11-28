import { Usuario } from './usuario.js';
export class Professor extends Usuario {
  constructor({ id, nome, email, departamento }) { super({ id, perfil: 'professor', nome, email }); this.departamento = departamento; }
}
