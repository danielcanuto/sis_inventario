# 3. Funcionalidades e Regras de Negócio

## Módulo: Accounts (Perfis de Acesso / RBAC)

O controle de acesso é implementado com `Group` + `Permission` nativos do Django (definidos de forma idempotente em `accounts/roles.py` e provisionados via `python manage.py setup_roles`).

### Perfis Previstos e Implementados
1. **Pesquisador** (e Público Anônimo):
   - Consulta apenas documentos `OSTENSIVO` com `workflow_status = 'HOMOLOGADO'`.
   - Não possui permissão de escrita em documentos, espécies, autoridades ou unidades produtoras.
2. **Estagiário**:
   - Acesso interno ao acervo (`OSTENSIVO` e `RESTRITO`, em qualquer status de fluxo).
   - Pode criar e editar documentos (`RASCUNHO` e `EM_REVISAO`), unidades produtoras, caixas e autoridades.
   - **Restrições:** não pode homologar documentos, não pode classificar ou alterar sigilo para `RESTRITO`, não pode excluir documentos e não gerencia espécies documentais.
3. **Supervisor**:
   - Tudo do Estagiário + revisão de documentos (`inventory.can_review_document`) e gestão completa de autoridades/unidades produtoras.
4. **Homologador**:
   - Autoridade técnica arquivística: pode **homologar** documentos (`inventory.can_homologate_document`), alterar documentos já homologados, definir/alterar o grau de sigilo `OSTENSIVO` ↔ `RESTRITO` (`inventory.can_change_access_level`) e excluir documentos.
5. **Administrador** (TI / `is_staff`):
   - Gestão de usuários, grupos e estrutura de espécies documentais e campos dinâmicos (`DocumentSpecies` / `MetadataFieldDef`).

### Endpoint de Identidade e Controle de Interface (Frontend)
- `GET /api/accounts/me/` (autenticado): retorna dados do usuário, `is_archive_staff`, lista de `roles` e `permissions` efetivas.
- **Frontend (`AuthProvider` / `useAuthUser`):** carrega `/api/accounts/me/` no layout administrativo (`/inventory`) e controla a exibição de links e ações:
  - Link **Espécies & Metadados**: visível apenas para `Administrador` / `is_staff`.
  - Botão **+ Novo Documento**, **Editar** e **Processar**: exibidos conforme `inventory.add_document` / `inventory.change_document` (documentos já `HOMOLOGADO` só habilitam edição para quem possui `inventory.can_homologate_document`).
  - Campos **Nível de Acesso (`RESTRITO`)** e **Status no Fluxo (`HOMOLOGADO`)**: liberados apenas para quem possui `inventory.can_change_access_level` e `inventory.can_homologate_document`, respectivamente.

---

## Módulo: Inventory (Inventário)
- **Regra 1:** Todo documento deve obrigatoriamente pertencer a uma Espécie Documental (`DocumentSpecies`).
- **Regra 2 (Fluxo de Validação):** Todo `Document` possui `workflow_status` (`RASCUNHO`, `EM_REVISAO`, `HOMOLOGADO`), com padrão `RASCUNHO`.
- **Regra 3 (Visibilidade Pública):** Usuários não autenticados e perfis externos (`Pesquisador`) visualizam somente documentos `OSTENSIVO` e `HOMOLOGADO`.
- **Regra 4 (Segurança no Servidor):** Apenas usuários com `inventory.can_homologate_document` podem definir `workflow_status = 'HOMOLOGADO'` ou alterar documentos já homologados; apenas usuários com `inventory.can_change_access_level` podem classificar ou alterar `access_level` para `RESTRITO`.

---

## Módulo: Loans (Empréstimos)
- **Regra 1:** Documentos com grau de sigilo "Restrito" necessitam de autorização especial para empréstimo.
- *(A detalhar)*
