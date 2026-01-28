# Stack Tecnológica

## Framework Principal

- **Nuxt 4.2+** - Meta-framework Vue.js com suporte SSR/SSG
- **Vue 3** - Framework JavaScript progressivo com Composition API
- **TypeScript 5.9+** - Desenvolvimento type-safe

## UI & Estilos

- **Nuxt UI 4.1+** - Biblioteca de componentes completa baseada em Tailwind CSS
- **Tailwind CSS** - Framework CSS utility-first (configurado via Nuxt UI)
- **Iconify** - Sistema de ícones com coleções Lucide e Simple Icons

## Visualização de Dados

- **ECharts 6.0+** - Biblioteca de gráficos poderosa
- **vue-echarts 8.0+** - Wrapper Vue 3 para ECharts

## Backend & Serviços

- **Supabase** - Backend-as-a-Service para autenticação e base de dados
- **@nuxtjs/supabase 2.0** - Módulo Nuxt para integração Supabase
- **Nitro** - Motor de servidor do Nuxt (APIs em `server/api/`)

## Gestão de Estado

- **Pinia** - Store oficial do Vue para gestão de estado
- **@pinia/nuxt** - Integração Pinia com Nuxt

## Ferramentas de Desenvolvimento

- **ESLint 9+** - Linting de código com módulo Nuxt ESLint
- **vue-tsc** - Type checking TypeScript para Vue
- **npm** - Gestor de pacotes
- **Vitest** - Framework de testes

## Comandos Comuns

```bash
# Desenvolvimento
npm run dev           # Inicia servidor dev em http://localhost:3000

# Build
npm run build         # Build para produção
npm run preview       # Preview do build de produção localmente

# Qualidade de Código
npm run lint          # Executa ESLint
npm run typecheck     # Executa verificação de tipos TypeScript

# Setup
npm install           # Instala dependências
npm run postinstall   # Prepara Nuxt (executa automaticamente após install)

# Testes
npm run test          # Executa testes com Vitest
```

## Configuração de Build

- **Gestor de Pacotes**: npm
- **Tipo de Módulo**: ESM (type: "module")
- **Optimizações Vite**: ECharts e vue-echarts são pre-bundled para arranque mais rápido do dev server
