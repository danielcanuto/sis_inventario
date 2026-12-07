# 5. Diário de Bordo, Contexto e Prompts (Dev Log)

> [!IMPORTANT]
> **Contexto para Inteligências Artificiais e Desenvolvedores**
> Ao retomar este projeto, a IA deve ler este arquivo para carregar o contexto exato de onde paramos, quais foram as últimas decisões e qual é a nossa linha de raciocínio.

## Entradas Recentes

### [Dezembro 2026] Implantação de Perfis de Acesso (RBAC) e Fluxo de Homologação
- **Interação:** Definição e implantação dos 5 perfis de acesso do sistema (`Pesquisador`, `Estagiário`, `Supervisor`, `Homologador`, `Administrador`) com fluxo de validação documental.
- **Implementação Realizada:**
  - `accounts/roles.py` e comando `python manage.py setup_roles` para provisionamento idempotente dos 5 grupos e permissões Django.
  - `accounts/models.py`: helpers `get_roles()`, `has_role()` e `is_archive_staff` em `CustomUser`.
  - `accounts/api_views.py`, `accounts/serializers.py`, `accounts/urls.py` e `core/urls.py`: endpoint `GET /api/accounts/me/`.
  - `inventory/models.py` (migration `0013`): campo `workflow_status` (`RASCUNHO`, `EM_REVISAO`, `HOMOLOGADO`) e permissões customizadas `can_review_document`, `can_homologate_document`, `can_change_access_level`.
  - `inventory/permissions.py`, `inventory/api_views.py`, `inventory/serializers.py`: aplicação de RBAC na API DRF e restrição de visibilidade pública para `OSTENSIVO` + `HOMOLOGADO`.
  - `inventory/tests.py`: suíte de 9 testes passando (`manage.py test inventory accounts`).
- **Documentação Atualizada:** `docs/03_funcionalidades_e_regras.md` e `docs/05_diario_de_bordo_e_prompts.md`.

### [Dezembro 2026 - Parte 2] Integração RBAC no Frontend Next.js
- **Implementação Realizada:**
  - `frontend/src/lib/api.ts`: tipagens `CurrentUser` e `WorkflowStatus` (`RASCUNHO`, `EM_REVISAO`, `HOMOLOGADO`).
  - `frontend/src/components/auth/AuthProvider.tsx`: contexto e hook `useAuthUser()` consumindo `GET /api/accounts/me/`.
  - `frontend/src/app/inventory/layout.tsx`: exibição do usuário e perfis reais no cabeçalho e ocultação do menu `Espécies & Metadados` para não-administradores.
  - `frontend/src/app/inventory/page.tsx`, `create/page.tsx`, `[id]/edit/page.tsx`: coluna de fluxo (`workflow_status`), bloqueio condicional de `+ Novo Documento`, `Editar`/`Processar`, `RESTRITO` e `HOMOLOGADO`.
  - Correção de tipagem em `species/create/page.tsx` e `species/[id]/edit/page.tsx`.
- **Validação:** `npm run lint` e `npm run build` no frontend concluídos com sucesso (0 erros).
- **Próximo Passo Planejado:** Realizar commit e push das alterações de RBAC (backend + frontend + docs) e iniciar a modelagem do módulo `loans`.

### [Maio 2026] Inicialização do Codex Locus
- **Interação:** O usuário solicitou o início de um sistema de arquivo (inventário, empréstimos, consultas).
- **Decisão Arquitetural:** Optou-se por um **Monólito Moderno** (Django + Tailwind CSS). O framework Next.js foi descartado para alinhar a tecnologia ao conhecimento prévio da liderança arquivista/desenvolvedora (Python/Django), garantindo produtividade sem perder o visual 2025.
- **Estado Atual:** 
  - O projeto base Django foi inicializado.
  - Apps modulares criados: `accounts`, `inventory`, `loans`, `consultation`.
  - Migrações iniciais realizadas com sucesso no banco SQLite (com previsão de migrar para PostgreSQL).
  - Estrutura de documentação criada (arquivos 01 a 05).
- **Próximo Passo Planejado:** Iniciar a configuração do Tailwind CSS no Django (Fase 1) ou avançar para a criação dos Models do módulo `inventory` (Fase 2).

---
### Prompt de Restauração de Contexto (Copie e cole na IA)
```markdown
"Retomando o desenvolvimento do Codex Locus. Leia a pasta `docs/` inteira, especialmente o arquivo `05_diario_de_bordo_e_prompts.md` para entender onde paramos. Quero continuar a partir do último 'Próximo Passo Planejado'."
```
