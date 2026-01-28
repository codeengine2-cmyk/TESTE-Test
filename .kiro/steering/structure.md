# Estrutura do Projeto

## Organização de Diretórios

```
app/
├── assets/css/           # Estilos globais e imports do Tailwind
├── components/           # Componentes Vue (auto-importados)
│   ├── auth/            # Componentes de autenticação
│   ├── common/          # Componentes reutilizáveis (header, filtros, modais)
│   │   └── filters/     # Componentes de filtros
│   ├── portfolio/       # Componentes da página de carteira
│   ├── settings/        # Componentes de configurações (clientes, contas)
│   └── transactions/    # Componentes de transações
├── composables/          # Composables Vue (lógica reutilizável)
│   ├── common/          # Composables comuns (auth, cache)
│   ├── portfolio/       # Lógica de carteira e cálculos
│   ├── settings/        # Lógica de configurações
│   └── transactions/    # Lógica de transações
├── layouts/             # Layouts de páginas
├── pages/               # Rotas baseadas em ficheiros
├── plugins/             # Plugins Nuxt (echarts, userProfile)
├── stores/              # Pinia stores (brokers, clients, portfolio, userProfile)
├── types/               # Definições de tipos TypeScript
│   ├── api/             # Tipos para APIs do servidor
│   └── shared/          # Tipos partilhados (entidades de domínio)
├── app.config.ts        # Configuração da aplicação (UI theme)
└── app.vue              # Shell da aplicação

server/
├── api/                 # Rotas da API (Nitro)
│   └── calculations/    # Endpoints de cálculos
└── utils/               # Utilitários do servidor
    └── couponCalculations.ts  # Cálculos de cupões

public/                  # Assets estáticos servidos na raiz
.nuxt/                   # Ficheiros gerados pelo Nuxt (gitignored)
```

## Ficheiros Principais

- **nuxt.config.ts** - Configuração principal do Nuxt (módulos, build, route rules)
- **app.config.ts** - Configuração runtime da aplicação (cores do tema UI)
- **tsconfig.json** - Configuração TypeScript
- **eslint.config.mjs** - Configuração ESLint
- **.env** - Variáveis de ambiente (gitignored, para desenvolvimento local)

## Convenções de Componentes

- Componentes em `app/components/` são auto-importados
- Usar PascalCase para nomes de ficheiros (ex: `ChartExample.vue`, `AppHeader.vue`)
- Componentes Nuxt UI são prefixados com `U` (ex: `UCard`, `UTable`, `UButton`)
- Organizar componentes por domínio/funcionalidade

## Estrutura de Páginas

- Páginas usam routing baseado em ficheiros de `app/pages/`
- `index.vue` mapeia para a rota raiz `/`
- Páginas principais: `login.vue`, `portfolio.vue`, `settings.vue`, `transactions.vue`

## Padrões de Plugins

- Plugins client-only usam sufixo `.client.ts` (ex: `echarts.client.ts`)
- Plugins são auto-registados de `app/plugins/`

## Abordagem de Estilos

- Estilos globais em `app/assets/css/main.css`
- Classes utilitárias Tailwind para estilização de componentes
- Personalização do tema Nuxt UI via `app.config.ts`
- Dark mode é tratado automaticamente pelo Nuxt UI

## Padrões de Configuração

- Regras específicas de rotas definidas em `nuxt.config.ts` sob `routeRules`
- Preferências de estilo ESLint: sem trailing commas, estilo de chavetas 1tbs
- Optimizações Vite para dependências pesadas em `nuxt.config.ts`

## Stores (Pinia)

- `brokers.ts` - Gestão de corretoras
- `clients.ts` - Gestão de clientes
- `portfolio.ts` - Estado da carteira
- `userProfile.ts` - Perfil do utilizador autenticado

## Tipos Partilhados

Entidades de domínio em `app/types/shared/`:
- `Asset.ts`, `Broker.ts`, `BrokerPricing.ts`
- `Client.ts`, `CustodyAccount.ts`, `CustodyAccountAccess.ts`
- `Portfolio.ts`, `Transaction.ts`, `UserProfile.ts`
