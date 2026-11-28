# Sistema de Matrículas

Aplicação acadêmica para organizar o currículo semestral, matrículas de alunos e consulta de turmas por professores. A interface usa HTML, CSS, JavaScript em módulos e Bootstrap; autenticação e persistência usam Supabase Auth e PostgreSQL.

## Perfis e funcionalidades

- **Secretaria:** cadastra disciplinas, atribui professor, abre o período de matrícula, monta o currículo do curso e encerra o semestre.
- **Aluno:** consulta disciplinas disponíveis, inscreve-se em até quatro opções obrigatórias e duas alternativas, e cancela inscrições enquanto o período estiver aberto.
- **Professor:** consulta as disciplinas atribuídas e os alunos com matrícula ativa.
- **Sistema:** aplica o limite de 60 alunos por disciplina, registra eventos de matrícula na fila `outbox_cobrancas` e cancela disciplinas com menos de três matrículas ativas ao encerrar o semestre.

O Supabase é necessário para login e uso das telas. Não há modo de demonstração com dados falsos.

## Requisitos

- Node.js 20.19+ ou 22.12+.
- Projeto Supabase com Auth habilitado.
- Usuários criados em Supabase Auth e perfis correspondentes cadastrados em `public.perfis`.

## Configuração

1. Instale as dependências com `npm install`.
2. Copie `.env.example` para `.env.local` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` usando as configurações do seu projeto Supabase. Use somente a chave pública `anon`/publishable no navegador; nunca use `service_role`.
3. No SQL Editor do Supabase, execute [`supabase/schema.sql`](supabase/schema.sql). O script cria as tabelas, políticas RLS e funções transacionais que aplicam as regras.
4. No Supabase Auth, crie usuários para os perfis. Em seguida, insira em `public.perfis` o mesmo UUID do Auth, nome, papel (`aluno`, `professor` ou `secretaria`) e, para alunos, o curso. Cadastre ao menos um curso antes de perfis de aluno.
5. Cadastre disciplinas no painel da secretaria. Crie currículos associando disciplinas ao curso e semestre; abra o período de matrícula com datas futuras/válidas.
6. Inicie com `npm run dev` e abra o endereço local informado pelo Vite.

## Regras de matrícula

O RPC `solicitar_matricula` valida o papel, o período ativo e suas datas, o semestre e o status da disciplina, até quatro opções obrigatórias, até duas alternativas e seis opções no total. Também bloqueia a 61ª matrícula. O bloqueio transacional por aluno e por disciplina evita que solicitações simultâneas ultrapassem limites. A matrícula e o evento de cobrança são gravados na mesma transação, na tabela outbox. Para enviar eventos a um sistema de cobranças real, configure uma Edge Function ou consumidor confiável para processar a outbox; o projeto não possui credenciais nem endpoint externo de cobrança.

O cancelamento é permitido somente ao próprio aluno, durante o período aberto. A secretaria pode encerrar um semestre; disciplinas com zero a duas matrículas ativas ficam canceladas e as demais são marcadas como mantidas.

## Arquitetura

O navegador executa páginas e módulos JavaScript. Os módulos de página validam o fluxo da interface e chamam serviços. Os serviços chamam Supabase Auth, consultas PostgREST e RPCs. Regras que exigem concorrência consistente são aplicadas no PostgreSQL em transações. RLS restringe operações por perfil. O evento de cobrança é armazenado na outbox para integração assíncrona.

- [Modelo de arquitetura](diagramas/arquitetura.mmd)
- [Casos de uso](diagramas/casos-de-uso.mmd)
- [Diagrama de classes](diagramas/diagrama-de-classes.mmd)
- [Schema PostgreSQL, RLS e RPCs](supabase/schema.sql)

Atualize os diagramas quando a implementação ou o feedback da aula alterar entidades, permissões ou fluxos. Os campos de cadastro que o enunciado não detalha (por exemplo, código da disciplina e semestre) foram definidos pelo grupo para permitir identificação e persistência.

## Estrutura

```text
paginas/                 Telas por perfil
codigo/js/modelos/        Entidades de domínio
codigo/js/servicos/       Autenticação, matrícula e disciplinas
codigo/js/paginas/        Inicialização e eventos de cada tela
codigo/js/configuracao/   Cliente Supabase
supabase/schema.sql       Estrutura, políticas e regras no banco
diagramas/               Arquitetura, casos de uso e classes
```

## Limites da integração de cobrança

A tabela `outbox_cobrancas` recebe o evento atomicamente com a matrícula. Ela permite entrega confiável, mas o envio ao sistema de cobranças externo requer endpoint/credenciais e um consumidor autenticado, que não foram fornecidos. Marque cada evento como `enviado` ou `erro` ao processá-lo.

## Autoria

- Gustavo Norberto Medeiros de Souza
