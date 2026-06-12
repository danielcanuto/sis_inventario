# Codex Locus - Sistema Corporativo de Gestão Arquivística

O **Codex Locus** é um sistema corporativo definitivo para gestão arquivística, padronização documental e curadoria de autoridades (ISAAR-CPF), construído com uma arquitetura híbrida de alta performance: backend **Django REST Framework** e frontend moderno em **Next.js v16 (React 19)** com estilização avançada em **Tailwind CSS v4** e componentes baseados no estilo **Base Nova (Base UI/Radix)** do `shadcn/ui`.

---

## 🏛️ Normas Arquivísticas Aplicadas

O sistema foi concebido em conformidade com as diretrizes do **Conselho Internacional de Arquivos (ICA)** e do **Conselho Nacional de Arquivos (CONARQ)**:

1. **ISAD(G) - Norma Geral Internacional de Descrição Arquivística**: A modelagem principal (`Document`) e o catálogo relacional (`MetadataFieldDef`) permitem implementar as 26 regras da ISAD(G), garantindo flexibilidade para descrever o acervo em diferentes níveis (Fundo, Série, Dossiê e Item).
2. **ISAAR(CPF) - Norma Internacional de Registro de Autoridade Arquivística**: O controle de autoridades através dos modelos `ActorProfile` e `Authority` isola e padroniza as entidades (Servidores, Órgãos, Discentes). Isso garante integridade e busca bidirecional em tempo recorde.

---

## 🛠️ Arquitetura de Software e DX (Developer Experience)

O projeto é estruturado em duas camadas principais integradas:

```
\\wsl$\Ubuntu\home\canuto\ttt\core\
├── package.json (Compilador CLI do Tailwind v4 na raiz)
├── static/css/input.css (Estilos globais dos templates tradicionais Django)
├── inventory/ (App Django principal contendo a API REST)
│   ├── models.py (Modelagem indexada de metadados e documentos)
│   ├── api_views.py (ViewSet de documentos com paginação e filtros no servidor)
│   └── serializers.py (Serializers DRF com criação dinâmica de Caixas Físicas)
└── frontend/ (Aplicação moderna em Next.js v16 e React 19)
    ├── components.json (Configuração do shadcn com estilo base-nova/Base UI)
    ├── next.config.ts (Configurações do Next.js com devIndicators limpos)
    └── src/
        ├── app/ (globals.css em OKLCH, Layout Administrativo e Portal Público)
        ├── components/ (ui/button.tsx, ui/input.tsx, ui/label.tsx, ui/combobox.tsx)
        └── lib/ (api.ts - instância Axios com interceptor JWT)
```

---

## 🚀 Padrões do Design System e Frontend

Para manter o patamar técnico e a integridade estética elevados (2025/2026 Ready), o projeto adota os seguintes padrões de desenvolvimento:

### 1. Tokenização HSL e OKLCH
* **Dark Mode Nativo**: Cores não são declaradas de forma absoluta (proibido usar classes estáticas como `indigo-600` ou `slate-100` diretamente nas views).
* **Camada Semântica**: Toda estilização deve utilizar variáveis semânticas de tema do [globals.css](file:///\\wsl$\Ubuntu\home\canuto\ttt\core\frontend\src\app\globals.css) (ex: `bg-background`, `text-foreground`, `bg-primary`, `border-border`).

### 2. Acessibilidade Aprimorada (WCAG 2.2)
* **Associação Semântica**: Todos os inputs/selects devem possuir um `id` associado, e seus respectivos rótulos descritivos devem utilizar o componente `<Label htmlFor={ID}>`.
* **Navegação por Teclado**: Componentes interativos complexos (como o `<Combobox>`) devem suportar navegação completa via setas (`ArrowUp/ArrowDown`), seleção por `Enter`, fechamento por `Escape` e perda de foco via `Tab` naturalmente.
* **Componentes Base**: Formulários devem prioritariamente reutilizar os componentes primitivos encapsulados (`Label`, `Input`, `Button`).

### 3. Performance sob Alta Volumetria
* **Paginação e Filtros Server-Side**: Para suportar acervos massivos sem travar a thread principal do navegador ( INP < 50ms), a filtragem client-side é proibida para grandes tabelas. O frontend Next.js realiza consultas paginadas enviando parâmetros de pesquisa (`?page=1&search=...`) debounced para a API paginada do Django.
* **Indexadores de Banco de Dados**: Buscas de documentos e chaves JSON no backend são otimizadas com o uso de `db_index=True` no modelo `Document` do Django.

---

## 💻 Guia Rápido de Instalação e Execução local

### Pré-requisitos
* Python 3.10 ou superior
* Node.js 18 ou superior

### Passo 1: Executando o Backend Django
1. Crie o seu ambiente virtual Python dentro da raiz do projeto:
   ```bash
   python -m venv .venv
   source .venv/bin/activate  # No Windows: .venv\Scripts\activate
   ```
2. Instale as dependências Python:
   ```bash
   pip install -r requirements.txt  # Caso exista, ou instale django e djangorestframework
   ```
3. Execute as migrações do banco de dados e inicie o servidor:
   ```bash
   python manage.py migrate
   python manage.py runserver
   ```
   *O backend Django estará disponível em `http://localhost:8000/`.*

### Passo 2: Executando o Frontend Next.js
1. Navegue até a pasta `frontend/`:
   ```bash
   cd frontend
   ```
2. Instale as dependências de pacotes npm:
   ```bash
   npm install
   ```
3. Inicie o servidor Next.js em modo de desenvolvimento local:
   ```bash
   npm run dev
   ```
   *O frontend moderno do Codex Locus estará rodando em `http://localhost:3000/`.*

---

## 📖 Fluxo de Desenvolvimento e Contribuição

Antes de submeter novas funcionalidades à homologação ou aprovação, o desenvolvedor deve validar os seguintes critérios do nosso **Checklist de Qualidade**:

- [ ] **Acessibilidade**: Leitores de tela conseguem ler e associar corretamente todos os campos do formulário (presença de `id` e `htmlFor`)?
- [ ] **Teclado**: A tela é 100% controlável por navegação de teclado (tecla `TAB`) sem o uso do mouse?
- [ ] **Contraste**: O Dark Mode é ativado perfeitamente adicionando a classe `.dark` e mantém o contraste regulamentar (WCAG 2.2)?
- [ ] **Volumetria**: Toda busca em tabelas com potencial de crescimento utiliza paginação no servidor?
- [ ] **TypeScript**: O código está completamente livre de tipagens genéricas `any`?
- [ ] **Design Tokens**: A interface respeita a paleta semântica sem cores hardcoded?
