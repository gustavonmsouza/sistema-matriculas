// A senha fica sob responsabilidade do Supabase Auth, não deste modelo.
export class Usuario {
  constructor({ id, perfil, nome, email }) { Object.assign(this, { id, perfil, nome, email }); }
}
