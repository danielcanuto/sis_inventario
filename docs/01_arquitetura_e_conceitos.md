# 1. Arquitetura e Conceitos (Codex Locus)

> [!NOTE]
> **Sobre este Documento**
> Base técnica do sistema. Alinha os fundamentos da Arquivologia (gestão documental) com as práticas de Engenharia de Software (2025).

## 1. Visão Geral do Sistema
O **Codex Locus** é um Sistema Informatizado de Gestão Arquivística. Seu objetivo é digitalizar e otimizar o controle de acervos, rastreabilidade de documentos físicos (empréstimos) e democratizar a consulta.

## 2. Decisão Arquitetural (Stack Tecnológica)
- **Backend:** `Python` + `Django 5+` (ORM robusto, excelente para modelagem complexa).
- **Banco de Dados:** `PostgreSQL` (integridade relacional, buscas textuais avançadas).
- **Frontend e Design System:** `Django Templates` + `Tailwind CSS`.
  - *Decisão:* Foi decidido usar um Monólito Moderno em vez de Next.js para maximizar a produtividade do time (que domina Python/Django) garantindo estética e performance de 2025 com Tailwind integrado.

## 3. Estrutura Modular (Domain-Driven Design)
1. **`accounts`**: Gestão de Identidade, perfis e autenticação customizada.
2. **`inventory`**: O coração arquivístico (Fundos, Séries, Unidades de Arquivamento, Metadados).
3. **`loans`**: Rastreabilidade e controle de fluxo (Check-in/Check-out).
4. **`consultation`**: Módulo de busca, recuperação da informação e difusão.

## 4. Modelagem de Conceitos Arquivísticos
* **Acervo/Fundo:** Raiz da organização (produtor).
* **Série Documental:** Agrupamento por função (ex: Portarias).
* **Unidade de Arquivamento:** Localização física (Caixa 01).
* **Metadados:** Temporalidade e restrição de acesso.
