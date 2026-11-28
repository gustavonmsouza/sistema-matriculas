# Sistema de Matrículas

Protótipo acadêmico do Laboratório 03 de Desenvolvimento de Interfaces Web para apoiar matrículas semestrais em uma universidade.

> **Estado:** v1 estrutural. As telas e os serviços são um esqueleto; persistência, autenticação e regras transacionais ainda não foram implementadas.

## Índice
- [Sobre o projeto](#sobre-o-projeto)
- [Requisitos do laboratório](#requisitos-do-laboratório)
- [Histórias de usuário](#histórias-de-usuário)
- [Tecnologias](#tecnologias)
- [Arquitetura e diagramas](#arquitetura-e-diagramas)
- [Instalação e execução](#instalação-e-execução)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Autores](#autores)

## Sobre o projeto
A secretaria prepara o currículo de cada semestre e mantém informações de cursos, disciplinas, professores e alunos. Alunos solicitam ou cancelam matrículas durante o período definido. Professores consultam os inscritos em suas disciplinas.

## Requisitos do laboratório
- HTML5, CSS3, JavaScript, Bootstrap 5 e Supabase (PostgreSQL e Supabase Auth) via supabase-js.
- Quatro opções obrigatórias e duas alternativas optativas por aluno.
- Matrículas e cancelamentos durante o período definido.
- Disciplina com ao menos três inscritos segue para o semestre seguinte; abaixo disso, é cancelada.
- Limite de 60 alunos por disciplina.
- Notificação ao sistema de cobranças após a inscrição.
- Professores consultam alunos por disciplina.
- Senhas usadas na validação do login; o protótipo prevê Supabase Auth.

## Histórias de usuário
- Como aluno, quero consultar as disciplinas do semestre para escolher minhas opções.
- Como aluno, quero registrar quatro opções obrigatórias e duas alternativas optativas durante o período de matrícula.
- Como aluno, quero cancelar uma matrícula durante o período permitido.
- Como professor, quero consultar os alunos inscritos em cada disciplina.
- Como secretaria, quero manter o currículo semestral e as informações de disciplinas, professores e alunos.
- Como sistema, quero encerrar disciplinas com menos de três inscritos e impedir novas inscrições quando houver 60 alunos.
- Como sistema, quero notificar cobranças após a inscrição no semestre.

## Tecnologias
- HTML5, CSS3 e JavaScript em módulos.
- Bootstrap 5 por CDN.
- Supabase PostgreSQL, Supabase Auth e supabase-js previstos para a etapa de implementação.

## Arquitetura e diagramas
As páginas organizam a navegação. Os modelos representam conceitos do enunciado e os serviços descrevem operações como esboços de métodos. Persistência, autenticação e integração com cobranças ainda não estão conectadas.
- [Casos de uso](diagramas/casos-de-uso.mmd)
- [Diagrama de classes](diagramas/diagrama-de-classes.mmd)

O enunciado não detalha campos de cadastro além do nome e dos créditos do curso; atributos adicionais devem ser definidos na modelagem da equipe.

## Instalação e execução
Não há etapa de compilação nesta versão. Abra index.html por um servidor local de arquivos estáticos (por exemplo, Live Server no VS Code) para servir os módulos JavaScript. Bootstrap é carregado pela CDN e requer internet. Supabase ainda não está configurado.

## Estrutura de pastas
    .
    ├── diagramas/                    # Diagramas
    ├── paginas/                       # Páginas por fluxo/perfil
    ├── codigo/
    │   ├── css/                      # Folhas de estilo CSS
    │   └── js/
    │       ├── configuracao/         # Configuração Supabase (esboço)
    │       ├── modelos/              # Modelos do domínio
    │       ├── paginas/              # Inicialização das páginas
    │       └── servicos/             # Operações da aplicação (esboços)
    ├── .env.example
    ├── .gitignore
    ├── index.html
    └── README.md

## Autores
- Gustavo Norberto Medeiros de Souza
