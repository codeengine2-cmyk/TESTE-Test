# Aliases de Importação

## Aliases do Nuxt 4

O projeto usa **apenas** o alias padrão do Nuxt 4:

- **`~/`** - Aponta para a pasta `app/` (diretório da aplicação Nuxt)

## ⚠️ Importante

- **NÃO usar `~~/`** - Este alias não existe no Nuxt 4
- **NÃO usar `@/`** - Usar apenas `~/`
- Todos os imports devem usar `~/` para aceder a ficheiros dentro de `app/`

## Regras de Uso

### Importar tipos do Supabase

```typescript
// ✅ CORRETO
import type { Database } from '~/types/database.types'

// ❌ ERRADO
import type { Database } from '~~/types/database.types'
import type { Database } from '@/types/database.types'
```

### Importar tipos partilhados

```typescript
// ✅ CORRETO
import type { Client } from '~/types/shared/Client'
import type { CustodyAccount } from '~/types/shared/CustodyAccount'
import type { Transaction } from '~/types/shared/Transaction'
import type { Asset } from '~/types/shared/Asset'
import type { Portfolio } from '~/types/shared/Portfolio'
```

### Importar stores (Pinia)

```typescript
// ✅ CORRETO
import { useClientsStore } from '~/stores/clients'
import { useBrokersStore } from '~/stores/brokers'
import { useUserProfileStore } from '~/stores/userProfile'
import { usePortfolioStore } from '~/stores/portfolio'
```

### Importar composables

```typescript
// ✅ CORRETO
import { useCustodyAccounts } from '~/composables/settings/useCustodyAccounts'
import { useAuth } from '~/composables/common/useAuth'
import { useTransactions } from '~/composables/transactions/useTransactions'
import { usePortfolioCalculations } from '~/composables/portfolio/usePortfolioCalculations'
```

### Importar componentes

```typescript
// ✅ CORRETO - Componentes são auto-importados pelo Nuxt
// Não é necessário importar explicitamente na maioria dos casos

// Se precisar importar explicitamente:
import MyComponent from '~/components/MyComponent.vue'
```

### Imports de bibliotecas externas

```typescript
// ✅ CORRETO - Usar imports diretos para bibliotecas
import { ref, computed, watch } from 'vue'
import { defineStore, storeToRefs } from 'pinia'
import type { TableColumn } from '@nuxt/ui'

// ✅ CORRETO - Usar #imports para auto-imports do Nuxt
import { useSupabaseClient, useSupabaseUser } from '#imports'
import { navigateTo } from '#app'
```

## Estrutura de Tipos

```
app/types/
├── database.types.ts      # Tipos gerados do Supabase
├── api/                   # Tipos para APIs do servidor
│   └── CalculationsApi.ts
└── shared/                # Tipos partilhados (entidades de domínio)
    ├── Asset.ts
    ├── Broker.ts
    ├── BrokerPricing.ts
    ├── Client.ts
    ├── CustodyAccount.ts
    ├── CustodyAccountAccess.ts
    ├── Portfolio.ts
    ├── Transaction.ts
    └── UserProfile.ts
```

## Resumo

| Tipo | Localização | Import Correto |
|------|-------------|----------------|
| Tipos Supabase | `app/types/database.types.ts` | `~/types/database.types` |
| Tipos partilhados | `app/types/shared/*.ts` | `~/types/shared/Client` |
| Tipos API | `app/types/api/*.ts` | `~/types/api/CalculationsApi` |
| Stores | `app/stores/*.ts` | `~/stores/clients` |
| Composables | `app/composables/**/*.ts` | `~/composables/...` |
| Componentes | `app/components/**/*.vue` | Auto-importados |
| Bibliotecas Vue/Pinia | node_modules | `vue`, `pinia` |
| Auto-imports Nuxt | Nuxt internals | `#imports`, `#app` |
