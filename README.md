# Sistema de Matrículas

![Status](https://img.shields.io/badge/status-protótipo%20funcional-blue)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3?logo=bootstrap&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase&logoColor=white)

> Protótipo web desenvolvido para o Laboratório 03 de Desenvolvimento de Interfaces Web da PUC Minas.

| Informação | Descrição |
| :--- | :--- |
| Curso | Engenharia de Software |
| Disciplina | Desenvolvimento de Interfaces Web |
| Laboratório | LAB03 - Sistema de Matrículas |
| Instituição | PUC Minas |
| Autor | Gustavo Norberto Medeiros de Souza |
| Repositório | [gustavonmsouza/sistema-matriculas](https://github.com/gustavonmsouza/sistema-matriculas) |

---

## Índice

- [Status do Projeto](#-status-do-projeto)
- [Sobre o Projeto](#-sobre-o-projeto)
- [Funcionalidades Principais](#-funcionalidades-principais)
- [Histórias de Usuário](#-histórias-de-usuário)
- [Tecnologias Utilizadas](#-tecnologias-utilizadas)
- [Arquitetura](#-arquitetura)
- [Modelagem](#-modelagem)
- [Instalação e Execução](#-instalação-e-execução)
- [Configuração do Supabase](#-configuração-do-supabase)
- [Cobranças](#-cobranças)
- [Demonstração](#-demonstração)
- [Testes](#-testes)
- [Estrutura de Pastas](#-estrutura-de-pastas)
- [Documentação Utilizada](#-documentação-utilizada)
- [Autores e Contribuição](#-autores-e-contribuição)

---

## 🚧 Status do Projeto

O protótipo está funcional e atende aos principais fluxos definidos no Laboratório 03.

- **Implementado:** autenticação por perfil, cadastro administrativo, currículos, períodos, matrícula, cancelamento, encerramento e consulta de turmas.
- **Persistência:** PostgreSQL do Supabase, com RLS e funções RPC transacionais.
- **Cobranças:** eventos registrados em uma outbox e preparados para entrega por Edge Function.
- **CI:** o workflow do GitHub Actions executa instalação e build em pushes e pull requests para `main`.
- **Publicação:** o front-end ainda não possui URL pública. A execução local depende do projeto Supabase configurado pela equipe.
- **API financeira:** o protótipo não envia eventos a uma API externa porque o enunciado não forneceu endpoint e, nesta etapa, a universidade informou que não possui essa API.

---

## 📝 Sobre o Projeto

O Sistema de Matrículas informa os cursos, disciplinas, currículos, professores e alunos de uma universidade. A secretaria administra a oferta semestral e os períodos de inscrição. Durante um período aberto, o aluno seleciona disciplinas obrigatórias e optativas; o professor consulta os alunos de suas disciplinas; e o sistema aplica limites de vagas e confirmações.

O projeto foi desenvolvido como protótipo acadêmico para demonstrar:

- interface responsiva com HTML, CSS, JavaScript e Bootstrap;
- autenticação e autorização por perfis;
- persistência relacional no PostgreSQL;
- regras de negócio executadas no banco em transações;
- integração preparada para um sistema de cobranças;
- alinhamento entre requisitos, casos de uso, diagrama de classes e código.

---

## ✨ Funcionalidades Principais

### Secretaria

- Cadastrar, editar e remover cursos.
- Cadastrar, editar e remover disciplinas.
- Criar e remover contas de alunos e professores.
- Atribuir um professor às disciplinas.
- Montar currículos por curso e semestre.
- Classificar disciplinas como obrigatórias ou optativas.
- Abrir e encerrar períodos de matrícula.
- Cancelar disciplinas com menos de três inscrições ao finalizar o semestre.
- Consultar eventos da integração de cobranças e reenfileirar falhas.

### Aluno

- Entrar por Supabase Auth.
- Consultar apenas disciplinas de seu currículo e semestre.
- Selecionar quatro disciplinas obrigatórias e duas alternativas.
- Confirmar uma seleção válida.
- Cancelar opções durante o período aberto.
- Ver o limite atual de 60 alunos por disciplina.

### Professor

- Consultar as disciplinas atribuídas.
- Consultar os alunos com matrícula ativa em cada disciplina.

### Regras aplicadas pelo banco

- Período de matrícula deve estar aberto.
- Somente alunos podem criar ou cancelar matrículas.
- Uma disciplina não pode ultrapassar 60 inscritos ativos.
- Uma confirmação exige exatamente 4 obrigatórias e 2 alternativas.
- Uma disciplina com menos de 3 inscrições é cancelada ao encerrar o semestre.
- Matrículas das disciplinas canceladas são encerradas.

---

## 📋 Histórias de Usuário

- Como secretaria, quero manter cursos e disciplinas para preparar a oferta semestral.
- Como secretaria, quero manter os dados de alunos e professores para administrar o acesso ao sistema.
- Como secretaria, quero montar currículos classificados em obrigatórios e optativos.
- Como secretaria, quero abrir um período com datas para controlar matrículas e cancelamentos.
- Como secretaria, quero encerrar o período e identificar disciplinas sem alunos suficientes.
- Como aluno, quero ver somente disciplinas do meu currículo para montar uma matrícula válida.
- Como aluno, quero selecionar quatro obrigatórias e duas optativas e confirmar minha matrícula.
- Como aluno, quero cancelar uma escolha dentro do período permitido.
- Como professor, quero consultar os alunos inscritos nas minhas disciplinas.
- Como sistema de cobranças, quero receber eventos relacionados a matrícula e cancelamento.

---

## 🛠 Tecnologias Utilizadas

### Front-end

- HTML5.
- CSS3.
- JavaScript ES modules.
- Bootstrap 5.3.
- Vite como servidor local e gerador de build estático.
- `@supabase/supabase-js` para Auth e acesso aos dados.

### Banco e serviços

- PostgreSQL hospedado no Supabase.
- Supabase Auth com e-mail e senha.
- Row Level Security para controle por perfil.
- Funções RPC para operações transacionais.
- Edge Functions para administração de usuários e outbox de cobranças.

### Infraestrutura

- Node.js e npm.
- GitHub Actions para CI.
- GitHub para versionamento dos modelos, código e documentação.

---

## 🏗 Arquitetura

O navegador contém páginas por perfil e módulos JavaScript de apresentação e serviços. Os serviços usam Supabase Auth para a sessão e chamam PostgREST ou RPC para os dados.

As operações concorrentes e os limites de matrícula são executados no PostgreSQL. O RLS restringe a leitura conforme o perfil. A criação de contas administrativas usa uma Edge Function, pois o `service_role` não pode ser exposto no navegador.

```mermaid
flowchart LR
  Browser[Navegador] --> Pages[Páginas por perfil]
  Pages --> Services[Serviços JavaScript]
  Services --> Auth[Supabase Auth]
  Services --> API[PostgREST e RPC]
  API --> DB[(PostgreSQL + RLS)]
  Services --> Admin[Edge Function de usuários]
  Admin --> Auth
  Admin --> DB
  DB --> Outbox[Outbox de cobranças]
  Worker[Edge Function de cobrança] --> Outbox
  Worker --> Billing[Sistema de cobranças]
```

---

## 🧩 Modelagem

Os artefatos UML estão versionados em [`diagramas/`](diagramas/):

- [Diagrama de casos de uso](diagramas/casos-de-uso.mmd)
- [Diagrama de classes](diagramas/diagrama-de-classes.mmd)
- [Diagrama de arquitetura](diagramas/arquitetura.mmd)

### Alinhamento entre modelo e implementação

- **Ator Aluno:** login, consulta de currículo, solicitação, confirmação e cancelamento.
- **Ator Professor:** consulta das turmas e respectivos alunos ativos.
- **Ator Secretaria:** manutenção de cursos, disciplinas, usuários, currículos e períodos.
- **Entidades principais:** Usuário, Aluno, Professor, Secretaria, Curso, Currículo, Disciplina, Período, Matrícula, Confirmação e Evento de Cobrança.
- **Processos críticos:** implementados em funções RPC no PostgreSQL.

O diagrama foi corrigido durante o projeto para representar a confirmação com quatro obrigatórias e duas alternativas, os estados das disciplinas e matrículas, os limites de vagas e a notificação de cobrança.

---

## 🔧 Instalação e Execução

### Pré-requisitos

- Node.js 20.19+ ou 22.12+.
- npm.
- Projeto Supabase com PostgreSQL e Auth.
- Supabase CLI para publicar Edge Functions e executar migrações.

### Front-end

```bash
npm install
cp .env.example .env.local
npm run check:config
npm run dev
```

Preencha as variáveis públicas no `.env.local`, conforme descrito abaixo. O Vite informa o endereço local da aplicação.

Para gerar a versão de produção:

```bash
npm run build
npm run preview
```

Os arquivos de produção são gerados em `dist/`.

---

## 🔑 Configuração do Supabase

1. Crie um projeto no Supabase.
2. Configure o `.env.local`:

   ```dotenv
   VITE_SUPABASE_URL=https://SEU_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=SUA_CHAVE_PUBLICA
   ```

   Nunca coloque `service_role` em variáveis `VITE_`.

3. Para um projeto novo, execute [`supabase/schema.sql`](supabase/schema.sql) no SQL Editor.
4. Para um projeto que já executou uma versão anterior, aplique as migrations em ordem:

   ```text
   supabase/migrations/202611280001_pendencias_laboratorio.sql
   supabase/migrations/202611300001_endurece_validacao_de_perfil.sql
   ```

5. Crie manualmente a primeira conta da secretaria em **Authentication > Users**.
6. Execute [`supabase/bootstrap-secretaria.sql`](supabase/bootstrap-secretaria.sql), substituindo o e-mail de exemplo pelo e-mail usado na conta criada.
7. Entre na área da secretaria e cadastre cursos, disciplinas, usuários e currículos.

### Edge Functions

```bash
supabase login
supabase link --project-ref SEU_PROJECT_REF
supabase functions deploy gerenciar-usuarios
supabase functions deploy processar-cobrancas
```

Configure os secrets necessários no Supabase antes de ativar o processamento automático:

```bash
supabase secrets set COBRANCAS_ENDPOINT=https://SISTEMA_INSTITUCIONAL/eventos COBRANCAS_TOKEN=SEU_TOKEN
```

Consulte os arquivos em [`supabase/functions/`](supabase/functions/) para detalhes das funções.

---

## 💳 Cobranças

Cada matrícula ativa cria um evento na tabela `outbox_cobrancas` na mesma transação da inscrição. Cada cancelamento cria um evento próprio.

O payload contém:

- tipo do evento;
- ID da matrícula;
- ID e e-mail do aluno;
- ID, código, nome e créditos da disciplina;
- semestre;
- tipo de opção para matrículas;
- motivo, quando aplicável ao cancelamento.

Quando houver uma API institucional, ela poderá receber os eventos por `POST` JSON com autenticação Bearer. O `Idempotency-Key` usa o ID do evento da outbox.

Como não existe API externa fornecida para este laboratório, o protótipo demonstra a outbox, o status e o reprocessamento das mensagens sem enviá-las a um terceiro.

---

## 🎥 Demonstração

Os seguintes cenários devem ser demonstrados na apresentação:

1. Login inválido é recusado.
2. Cada perfil é direcionado para sua área.
3. A secretaria cria curso, disciplinas, usuários, currículo e período.
4. O aluno vê somente disciplinas do seu currículo.
5. O aluno seleciona quatro obrigatórias e duas optativas.
6. Uma matrícula incompleta não pode ser confirmada.
7. A 61ª inscrição é recusada.
8. O cancelamento funciona somente durante o período aberto.
9. O professor consulta somente os alunos das suas disciplinas.
10. A secretaria encerra o semestre e disciplinas abaixo de três inscrições são canceladas.
11. Eventos de matrícula e cancelamento aparecem na outbox.

**Links pendentes de publicação na entrega:** URL de demonstração, captura de tela e vídeo de apresentação podem ser incluídos nesta seção depois do deploy.

---

## 🧪 Testes

### Build automatizado

O projeto possui GitHub Actions em [`.github/workflows/build.yml`](.github/workflows/build.yml). Cada push ou pull request executa:

```bash
npm ci
npm run build
```

Validação local executada:

```text
npm run build
✓ build concluído com sucesso
```

### Testes integrados manuais

Os testes integrados dependem de um projeto Supabase configurado e de dados reais. Registrar o resultado de cada cenário antes da apresentação final:

| Cenário | Resultado esperado | Situação |
| :--- | :--- | :--- |
| Login por perfil | Redireciona para área autorizada | Pendente de execução integrada |
| Matrícula incompleta | Solicitação recusada | Pendente de execução integrada |
| Matrícula válida | Confirmação de 4 obrigatórias e 2 alternativas | Pendente de execução integrada |
| 60ª/61ª inscrição | 60 aceita, 61 recusada | Pendente de execução integrada |
| Cancelamento | Permitido somente no período aberto | Pendente de execução integrada |
| Encerramento | Disciplinas com menos de 3 alunos são canceladas | Pendente de execução integrada |
| Consulta do professor | Lista somente alunos ativos das próprias disciplinas | Pendente de execução integrada |
| Outbox | Registra matrícula e cancelamento | Pendente de execução integrada |

---

## 📁 Estrutura de Pastas

```text
paginas/                       Páginas HTML por perfil
codigo/css/                    Estilos compartilhados
codigo/js/modelos/             Entidades do domínio
codigo/js/servicos/            Serviços de autenticação e matrícula
codigo/js/paginas/             Inicialização e eventos das páginas
codigo/js/configuracao/        Configuração do cliente Supabase
diagramas/                     Casos de uso, classes e arquitetura
supabase/schema.sql            Schema completo do banco
supabase/migrations/           Migrations de atualização
supabase/functions/            Edge Functions
scripts/                       Scripts de validação
.github/workflows/             Workflow de build
```

---

## 📚 Documentação Utilizada

- [Enunciado do Laboratório 03](https://github.com/joaopauloaramuni/desenvolvimento-de-interfaces-web/tree/main/PROJETOS)
- [Template de README indicado pelo docente](https://github.com/joaopauloaramuni/desenvolvimento-de-interfaces-web/blob/main/TEMPLATES/template_README.md)
- [HTML - MDN](https://developer.mozilla.org/docs/Web/HTML)
- [CSS - MDN](https://developer.mozilla.org/docs/Web/CSS)
- [JavaScript - MDN](https://developer.mozilla.org/docs/Web/JavaScript)
- [Bootstrap 5](https://getbootstrap.com/docs/5.3/)
- [Supabase](https://supabase.com/docs)
- [Supabase Auth](https://supabase.com/docs/guides/auth)
- [Supabase JavaScript](https://supabase.com/docs/reference/javascript/introduction)
- [Supabase Edge Functions](https://supabase.com/docs/guides/functions)

---

## 👤 Autores e Contribuição

**Gustavo Norberto Medeiros de Souza**

Este projeto acadêmico não especifica uma licença de redistribuição. Solicite autorização ao autor antes de reutilizar o código fora da disciplina.
