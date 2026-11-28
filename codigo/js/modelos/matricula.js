export class Matricula {
  constructor({ id, alunoId, aluno_id = alunoId, disciplinaId, disciplina_id = disciplinaId, tipoOpcao, tipo_opcao = tipoOpcao, semestre, situacao = 'ativa', status = situacao, criadaEm = new Date(), criada_em = criadaEm, disciplina = null, disciplinas = disciplina }) {
    Object.assign(this, { id, alunoId: aluno_id, aluno_id, disciplinaId: disciplina_id, disciplina_id, tipoOpcao: tipo_opcao, tipo_opcao, semestre, situacao: status, status, criadaEm: criada_em, criada_em, disciplina: disciplinas, disciplinas });
  }
}
