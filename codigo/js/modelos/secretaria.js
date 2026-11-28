import { Usuario } from './usuario.js';
export class Secretaria extends Usuario {
  constructor({ id, nome, email }) { super({ id, perfil: 'secretaria' }); this.nome = nome; this.email = email; }
}
