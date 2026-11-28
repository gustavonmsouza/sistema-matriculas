# Sistema de Matrículas

Aplicação web acadêmica para organizar currículos semestrais, inscrições dos alunos e consulta de turmas. O projeto nasceu como protótipo do Laboratório 03 de Desenvolvimento de Interfaces Web e está em desenvolvimento.

## Índice

- [Status](#status-do-projeto)
- [Links úteis](#links-úteis)
- [Sobre o projeto](#sobre-o-projeto)
- [Funcionalidades](#funcionalidades-principais)
- [Histórias de usuário](#histórias-de-usuário)
- [Tecnologias](#tecnologias-utilizadas)
- [Arquitetura](#arquitetura)
- [Instalação e execução](#instalação-e-execução)
- [Configuração do Supabase](#configuração-do-supabase)
- [Integração com cobranças](#integração-com-cobranças)
- [Deploy](#deploy)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Demonstração e validação](#demonstração-e-validação)
- [Documentação utilizada](#documentação-utilizada)
- [Autores, contribuição e licença](#autores-contribuição-e-licença)

## Status do projeto

Protótipo funcional em código. A execução com dados reais depende de configurar um projeto Supabase, aplicar o schema ou a migração e cadastrar a conta inicial da secretaria. O envio externo de cobranças depende do endpoint e das credenciais do sistema da universidade. Não há URL de demonstração pública ou capturas de tela incluídas ainda.

## Links úteis

- Código-fonte: [repositório do Sistema de Matrículas](https://github.com/gustavonmsouza/sistema-matriculas)
- Modelo de arquitetura: [`diagramas/arquitetura.mmd`](diagramas/arquitetura.mmd)
- Modelo de classes: [`diagramas/diagrama-de-classes.mmd`](diagramas/diagrama-de-classes.mmd)
- Casos de uso: [`diagramas/casos-de-uso.mmd`](diagramas/casos-de-uso.mmd)
- Banco e políticas: [`supabase/schema.sql`](supabase/schema.sql)

## Sobre o projeto

A secretaria prepara o currículo de cada curso e semestre, mantém as disciplinas e atribui professores. Durante o período de matrícula, cada aluno escolhe quatro disciplinas obrigatórias e duas optativas previstas no seu currículo. O sistema impede inscrições acima de 60 alunos por disciplina. No encerramento, disciplinas com menos de três inscrições ativas são canceladas. Professores consultam as listas de alunos das disciplinas que ministram.

O projeto atende a uma atividade acadêmica e serve como protótipo para demonstrar os fluxos de matrícula e a persistência relacional com autenticação por perfil.

## Funcionalidades principais

- Login e controle de acesso por perfil usando Supabase Auth.
- Secretaria: cadastro, edição e remoção de cursos e disciplinas; criação e manutenção de contas de aluno e professor; atribuição de professor; período de matrícula; currículo com componentes obrigatórios e optativos; encerramento de semestre.
- Aluno: consulta apenas das disciplinas do seu currículo, seleção de quatro obrigatórias e duas optativas, confirmação da matrícula e cancelamento durante o período aberto.
- Professor: consulta de alunos com inscrições ativas nas próprias disciplinas.
- PostgreSQL aplica as regras de matrícula em transações, com Row Level Security (RLS).
- Cada matrícula e cancelamento cria um evento de cobrança na outbox. Uma Edge Function envia os eventos ao endpoint configurado e permite reprocessar falhas.

## Histórias de usuário

- Como **secretaria**, quero cadastrar cursos e disciplinas para preparar a oferta de cada semestre.
- Como **secretaria**, quero manter os dados de alunos e professores para administrar o acesso ao sistema.
- Como **secretaria**, quero montar e editar o currículo do curso, classificando disciplinas como obrigatórias ou optativas.
- Como **secretaria**, quero abrir um período de matrícula com datas definidas para controlar quando os alunos podem se inscrever ou cancelar.
- Como **aluno**, quero ver somente as disciplinas do currículo do meu curso para montar uma matrícula válida.
- Como **aluno**, quero escolher quatro disciplinas obrigatórias e duas optativas e confirmar a matrícula do semestre.
- Como **aluno**, quero cancelar uma inscrição dentro do período para poder ajustar minhas escolhas.
- Como **professor**, quero consultar os alunos inscritos nas disciplinas atribuídas a mim.
- Como **sistema**, quero impedir a 61ª inscrição em uma disciplina e cancelar no encerramento as disciplinas com menos de três alunos.
- Como **sistema de cobranças**, quero receber eventos de matrícula e cancelamento com a identificação do aluno, disciplina, semestre e créditos.

## Tecnologias utilizadas

### Front-end

- HTML5 e CSS3.
- JavaScript ES modules.
- Bootstrap 5.3.
- Vite para servidor local e build estático.
- `@supabase/supabase-js` 2.119.2+ para Auth e acesso ao banco.

### Banco e serviços

- PostgreSQL hospedado no Supabase.
- Supabase Auth para autenticação por e-mail e senha.
- Row Level Security, funções RPC transacionais e Supabase Edge Functions (Deno).
- O sistema de cobrança é integrado por HTTP, por meio da Edge Function e de um endpoint configurado pela instituição.

### Infraestrutura

- Repositório GitHub.
- O front-end pode ser publicado como site estático. Edge Functions são implantadas no Supabase.
- Não usa containerização ou aplicação mobile.

## Arquitetura

O navegador contém páginas por perfil, módulos de inicialização e serviços de aplicação. Os serviços chamam Supabase Auth para login e PostgREST/RPC para dados. As regras que envolvem concorrência, limites e estado da matrícula são aplicadas no PostgreSQL em transações; RLS limita a leitura conforme o papel. O cadastro administrativo usa uma Edge Function porque criação de contas Auth exige `service_role`, que nunca é exposta no navegador. A cobrança usa uma outbox para gravar o evento na mesma transação da matrícula e uma Edge Function autenticada para entrega com chave de idempotência.

```mermaid
flowchart LR
  Paginas[HTML e módulos de página] --> Servicos[Serviços JavaScript]
  Servicos --> Auth[Supabase Auth]
  Servicos --> RPC[RPC e PostgREST]
  RPC --> DB[(PostgreSQL com RLS)]
  Servicos --> Admin[Edge Function de usuários]
  Admin --> Auth
  Admin --> DB
  DB --> Outbox[Outbox de cobranças]
  Worker[Edge Function processadora] --> Outbox
  Worker --> Cobranca[Sistema de cobranças]
```

Os diagramas versionados estão em [`diagramas/`](diagramas/). As versões anteriores permanecem no histórico Git. Revise-os com o feedback recebido em aula antes da apresentação final.

## Instalação e execução

### Pré-requisitos

- Node.js 20.19+ ou 22.12+ e npm.
- Projeto Supabase com Auth e PostgreSQL.
- Supabase CLI para publicar Edge Functions e migrações.

### Front-end

```bash
npm install
cp .env.example .env.local
# Edite .env.local com os valores públicos do seu projeto Supabase.
npm run check:config
npm run dev
```

Abra o endereço local indicado pelo Vite. Para gerar a versão estática, use `npm run build`; os arquivos são criados em `dist/`.

## Configuração do Supabase

1. Preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em `.env.local`. Use a chave anon/publishable; nunca coloque `service_role` em variáveis `VITE_`.
2. Para um projeto vazio, execute [`supabase/schema.sql`](supabase/schema.sql) pelo SQL Editor. Se já executou a versão anterior do schema, execute a migração [`supabase/migrations/202611280001_pendencias_laboratorio.sql`](supabase/migrations/202611280001_pendencias_laboratorio.sql) uma única vez.
3. Crie a primeira conta da secretaria em **Supabase → Authentication → Users**. Depois, execute [`supabase/bootstrap-secretaria.sql`](supabase/bootstrap-secretaria.sql) no SQL Editor após substituir o e-mail de exemplo.

4. Entre como secretaria, cadastre ao menos um curso e as disciplinas; depois monte o currículo e abra o período. Contas de alunos e professores são criadas pela tela da secretaria; ela define a senha inicial.
5. Publique as funções administrativas e de cobrança:

   ```bash
   supabase login
   supabase link --project-ref SEU_PROJECT_REF
   supabase functions deploy gerenciar-usuarios
   supabase functions deploy processar-cobrancas
   supabase secrets set COBRANCAS_ENDPOINT=https://sistema-da-universidade/eventos COBRANCAS_TOKEN=SEU_TOKEN CRON_SECRET=UM_SEGREDO_LONGO
   ```

6. Ative as extensões `pg_cron` e `pg_net` no Supabase. Guarde a URL do projeto e `CRON_SECRET` no Vault e agende a chamada abaixo; não grave o segredo diretamente no histórico SQL:

   ```sql
   select vault.create_secret('https://SEU_PROJECT_REF.supabase.co', 'matriculas_project_url');
   select vault.create_secret('SEU_CRON_SECRET', 'matriculas_worker_secret');

   select cron.schedule(
     'processar-outbox-cobrancas',
     '* * * * *',
     $$
     select net.http_post(
       url := (select decrypted_secret from vault.decrypted_secrets where name='matriculas_project_url') || '/functions/v1/processar-cobrancas',
       headers := jsonb_build_object(
         'Content-Type','application/json',
         'Authorization','Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='matriculas_worker_secret')
       ),
       body := '{}'::jsonb
     );
     $$
   );
   ```

   A função processa até 20 eventos por chamada. Ela usa chave de idempotência, registra sucesso ou falha e permite tentar novamente os eventos com erro na tela da secretaria.

## Integração com cobranças

O endpoint externo deve aceitar `POST` JSON e autenticação Bearer. Cada corpo contém `evento` (`matricula` ou `cancelamento`), IDs, e-mail do aluno, disciplina, créditos, semestre e tipo de opção. O header `Idempotency-Key` contém o ID do evento da outbox. Configure o endpoint e token apenas como secrets da Edge Function. Sem esses valores e sem agendamento do worker, eventos ficam registrados na outbox e não chegam ao sistema financeiro.

## Deploy

O front-end pode ser publicado em Vercel, Netlify ou hospedagem estática: configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no ambiente de build, execute `npm run build` e publique `dist/`. As Edge Functions e secrets continuam no Supabase. Ainda não há uma implantação pública deste protótipo.

O GitHub Actions executa `npm ci` e `npm run build` em pushes para `main` e pull requests. O build não precisa de credenciais Supabase; para executar localmente o check de configuração, rode `npm run check:config` depois de preencher `.env.local`.

## Estrutura de pastas

```text
paginas/                       Páginas por perfil
codigo/css/                    Estilos compartilhados
codigo/js/modelos/             Entidades do domínio
codigo/js/servicos/            Auth, matrículas e manutenção
codigo/js/paginas/             Eventos e renderização das páginas
codigo/js/configuracao/        Cliente Supabase
supabase/schema.sql            Banco para projeto novo
supabase/migrations/           Atualização de banco existente
supabase/functions/            Funções administrativas e outbox
diagramas/                     Casos de uso, classes e arquitetura
```

## Demonstração e validação

Não há demo hospedada ou capturas de tela no momento. Para demonstrar localmente, configure o Supabase, cadastre dados de exemplo pela secretaria e percorra estes cenários:

1. Login inválido é recusado e cada perfil é direcionado à sua área.
2. Secretaria cria curso, disciplinas, usuários, currículo e período.
3. Aluno vê apenas as disciplinas do próprio currículo, seleciona 4 obrigatórias + 2 optativas e confirma; tentativas com quantidade incorreta são recusadas.
4. Matrícula não aceita uma 61ª inscrição, e cancelamento só funciona durante o período aberto.
5. Professor consulta alunos ativos apenas nas disciplinas atribuídas.
6. Ao encerrar o semestre, disciplinas com menos de três inscrições ativas são canceladas.
7. Worker envia matrícula/cancelamento à API configurada e falhas aparecem para reprocessamento.

Ainda não há suíte automatizada. O teste integrado dessas operações requer as credenciais e a configuração do projeto Supabase da equipe.

## Documentação utilizada

- [Enunciado do Laboratório 03](https://github.com/joaopauloaramuni/desenvolvimento-de-interfaces-web/tree/main/PROJETOS)
- [Template de README indicado pelo docente](https://github.com/joaopauloaramuni/desenvolvimento-de-interfaces-web/blob/main/TEMPLATES/template_README.md)
- [HTML](https://developer.mozilla.org/docs/Web/HTML), [CSS](https://developer.mozilla.org/docs/Web/CSS) e [JavaScript](https://developer.mozilla.org/docs/Web/JavaScript)
- [Bootstrap 5](https://getbootstrap.com/docs/5.3/)
- [Supabase Auth](https://supabase.com/docs/guides/auth)
- [Supabase JavaScript](https://supabase.com/docs/reference/javascript/introduction)
- [Supabase Auth Admin API](https://supabase.com/docs/reference/javascript/admin-api)
- [Supabase Edge Functions](https://supabase.com/docs/guides/functions)
- [Segredos disponíveis nas Edge Functions](https://supabase.com/docs/guides/functions/secrets)
- [Agendamento de Edge Functions](https://supabase.com/docs/guides/functions/schedule-functions)

## Autores, contribuição e licença

- Gustavo Norberto Medeiros de Souza

Para contribuir, abra uma issue ou pull request no repositório. Este projeto acadêmico não especifica uma licença de redistribuição; consulte o autor antes de reutilizar o código fora da disciplina.
