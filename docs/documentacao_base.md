# Documentação Base: Sistema de Arquivo (Codex Locus)

> [!NOTE]
> **Sobre este Documento**
> Este documento serve como a "Bíblia" do projeto Codex Locus. Ele foi escrito para alinhar os fundamentos da Arquivologia (gestão documental) com as melhores práticas de Engenharia de Software (2025). É a base de consulta para a liderança técnica do projeto (Arquivista Desenvolvedor) e para futuras atualizações ou novos membros da equipe.

## 1. Visão Geral do Sistema
O **Codex Locus** é um Sistema Informatizado de Gestão Arquivística. Seu objetivo é digitalizar e otimizar o controle de acervos, rastreabilidade de documentos físicos (empréstimos) e democratizar a consulta, garantindo a integridade e segurança da informação.

## 2. Decisão Arquitetural (Stack Tecnológica)

Considerando que a liderança do projeto possui domínio em **Django e Python** e a necessidade de entregar valor de forma ágil, consistente e manutenível, a arquitetura escolhida é o **Monólito Moderno**.

### Tecnologias Adotadas:
- **Backend e Lógica de Negócios:** `Python` + `Django 5+`
  - *Por que?* O Django (com seu ORM robusto e painel de administração) é perfeito para modelar dados arquivísticos complexos de forma rápida.
- **Banco de Dados:** `PostgreSQL`
  - *Por que?* Suporta alto volume de relacionamentos, buscas textuais avançadas e integridade relacional exigida para sistemas de acervo.
- **Frontend e Design System:** `Django Templates` + `Tailwind CSS`
  - *Por que?* Evita a curva de aprendizado de frameworks JS (como Next.js), mantendo o desenvolvimento concentrado no Python. O Tailwind garante uma interface de alto padrão (padrões 2025), acessibilidade (WCAG 2.2) e responsividade sem precisar sair do ecossistema Django. O Tailwind será configurado diretamente no Django.

## 3. Estrutura Modular (Domain-Driven Design)

O sistema foi dividido em módulos (apps) independentes, respeitando o princípio de responsabilidade única:

1. **`accounts` (Gestão de Identidade):**
   - Controle de usuários, perfis de acesso (ex: Arquivista, Usuário Comum, Pesquisador). Preparado para futura integração governamental (gov.br).
2. **`inventory` (Inventário e Catalogação):**
   - O coração arquivístico. Responsável pelos modelos de Acervos, Caixas, Pastas, Portarias e Metadados. Permite importação de dados legados via CSV.
3. **`loans` (Controle de Empréstimos):**
   - Rastreabilidade. Quem pegou o documento físico? Quando deve ser devolvido? Histórico de trâmite documental.
4. **`consultation` (Consulta e Difusão):**
   - Interface de busca rápida e avançada para recuperação da informação.

## 4. Modelagem de Conceitos Arquivísticos

O banco de dados deve refletir os princípios da Arquivologia (como o Princípio do Respeito aos Fundos e a ordem original).

* **Acervo/Fundo:** A raiz da organização. Todo documento pertence a um produtor.
* **Série Documental:** Agrupamento de documentos com a mesma função (ex: "Portarias", "Contratos").
* **Unidade de Arquivamento:** A localização física (Caixa 01, Estante B).
* **Metadados Temporais e de Acesso:** Data de produção, prazo de guarda (Tabela de Temporalidade), e grau de sigilo (Público, Restrito).

## 5. Etapas de Desenvolvimento (Roadmap)

### Fase 1: Fundação e Segurança (Atual)
- Setup do projeto modular.
- Configuração de ambiente e Banco de Dados (PostgreSQL).
- Criação do `CustomUser` no app `accounts`.
- Configuração inicial do Tailwind CSS integrado aos templates do Django.

### Fase 2: Módulo de Inventário (Core)
- Criação dos Models no app `inventory` (Acervo, Série, Documento).
- Criação das Views de listagem e detalhamento.
- Desenvolvimento de ferramenta de importação de CSV para carga inicial do acervo.

### Fase 3: Rastreabilidade (Empréstimos)
- Criação dos Models no app `loans` vinculados aos Documentos do Inventário e aos Usuários.
- Interfaces de "Check-in" e "Check-out" de documentos físicos.
- Painel (Dashboard) de documentos em atraso.

### Fase 4: Busca e Filtros
- Implementação de buscas avançadas no app `consultation`.
- Filtros por temporalidade, tipo documental e metadados.

### Fase 5: UI/UX e Acessibilidade (Polimento)
- Refinamento do Design System com Tailwind.
- Implementação de micro-interações (feedbacks de sucesso/erro).
- Auditoria de acessibilidade garantindo navegação por teclado e suporte a leitores de tela para formulários.

---
*Este documento é vivo e deve ser atualizado conforme a evolução do desenvolvimento e a tomada de novas decisões arquiteturais.*
