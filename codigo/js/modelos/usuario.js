// A senha fica sob responsabilidade do Supabase Auth, não deste modelo.
export class Usuario {
  constructor({ id, perfil, papel = perfil, nome, email }) { Object.assign(this, { id, perfil, papel, nome, email }); }
}
