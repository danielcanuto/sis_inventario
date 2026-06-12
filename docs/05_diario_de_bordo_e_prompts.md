# 5. Diário de Bordo, Contexto e Prompts (Dev Log)

> [!IMPORTANT]
> **Contexto para Inteligências Artificiais e Desenvolvedores**
> Ao retomar este projeto, a IA deve ler este arquivo para carregar o contexto exato de onde paramos, quais foram as últimas decisões e qual é a nossa linha de raciocínio.

## Entradas Recentes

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
