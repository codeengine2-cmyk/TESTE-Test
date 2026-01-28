# Guia de Projeto — Nuxt 4

⚠️ **Atenção**  
Este documento é um **guia baseado em boas práticas e na documentação oficial**.  
**Sempre seguir as orientações do desenvolvedor responsável pelo projeto.**

---

## 1) Estrutura de Pastas (Nuxt 4)

```
my-nuxt-app/
├─ app/
│  ├─ assets/           # fontes, ícones, imagens processadas, CSS global
│  ├─ components/       # componentes de UI (pequenos, reusáveis)
│  │  ├─ auth/         # componentes de autenticação
│  │  ├─ common/       # componentes comuns reutilizáveis
│  │  ├─ portfolio/    # componentes de carteira
│  │  ├─ settings/     # componentes de configurações
│  │  └─ transactions/ # componentes de transações
│  ├─ composables/      # funções reativas (useX) e estados partilhados
│  │  ├─ common/       # composables comuns (auth, cache)
│  │  ├─ portfolio/    # lógica de carteira
│  │  ├─ settings/     # lógica de configurações
│  │  └─ transactions/ # lógica de transações
│  ├─ layouts/          # layouts de páginas
│  ├─ middleware/       # middlewares de rota
│  ├─ pages/            # rotas baseadas em ficheiros
│  ├─ plugins/          # registos de libs (client/server)
│  ├─ stores/           # Pinia stores
│  ├─ types/            # tipos TypeScript
│  │  ├─ api/          # tipos para APIs do servidor
│  │  └─ shared/       # tipos partilhados (entidades de domínio)
│  ├─ app.vue           # shell da app
│  └─ app.config.ts     # configurações da app
├─ server/
│  ├─ api/              # rotas server (Nitro)
│  └─ utils/            # utilitários server-side
├─ public/              # ficheiros estáticos servidos como raiz (/)
├─ nuxt.config.ts
└─ .env
```

---

## 2) Princípios de Arquitetura

1. **Componentizar ao máximo**  
   - Componentes pequenos, coesos e reusáveis
   - Nada de lógica de dados dentro de componentes — usar **composables**
   - Ao criar componentes, usar ID fixo para evitar problemas de hidratação

2. **Composables para lógica de domínio**  
   - `/app/composables/useX.ts` → busca de dados, regras de negócio, orquestração
   - Componente apenas consome o composable

3. **Responsabilidade única**  
   - Um ficheiro faz **uma única coisa bem feita**. Se crescer, dividir.

4. **Tipos corretos**  
   - Sempre tipar props, emits, retornos, estados e contratos de API
   - Evitar `any`; preferir tipagem explícita

5. **Sempre TypeScript**  
   - `lang="ts"` nos componentes Vue
   - Tipos em `/app/types/`

6. **Padrão de camadas**  
   - **UI (`components`)** → **Composables (`composables`)** → **Acesso a dados (`server/api` ou SDK)**

---

## 3) Regras de Nomenclatura

- **Componentes Vue (`/app/components`)** → **PascalCase**  
  Ex.: `UserCard.vue`, `AuthForm.vue`, `TransactionsTable.vue`

- **Páginas (`/app/pages`)** → **minúsculas**  
  Ex.: `login.vue`, `portfolio.vue`, `settings.vue`, `transactions.vue`

- **Layouts (`/app/layouts`)** → **kebab-case**  
  Ex.: `base-layout.vue`

- **Composables (`/app/composables`)** → prefixo `use` + PascalCase  
  Ex.: `useAuth.ts`, `useTransactions.ts`, `usePortfolioCalculations.ts`

- **Stores (`/app/stores`)** → camelCase  
  Ex.: `clients.ts`, `brokers.ts`, `portfolio.ts`, `userProfile.ts`

- **Tipos (`/app/types`)** → PascalCase para interfaces/tipos  
  Ex.: `Client.ts`, `Transaction.ts`, `Portfolio.ts`

- **APIs do servidor (`/server/api`)** → kebab-case ou estrutura de pastas  
  Ex.: `calculations/coupon.get.ts`

---

## 4) Padrões de Código

### Componentes Vue

```vue
<script setup lang="ts">
// Imports explícitos
import { ref, computed } from 'vue'
import { useTransactions } from '~/composables/transactions/useTransactions'
import type { Transaction } from '~/types/shared/Transaction'

// Props e emits tipados
const props = defineProps<{
  clientId: string
}>()

const emit = defineEmits<{
  (e: 'update', value: Transaction): void
}>()

// Composables
const { transactions, loading } = useTransactions()
</script>

<template>
  <!-- Template -->
</template>
```

### Composables

```typescript
// app/composables/transactions/useTransactions.ts
import { ref, computed } from 'vue'
import type { Transaction } from '~/types/shared/Transaction'

export function useTransactions() {
  // Estado reativo
  const transactions = ref<Transaction[]>([])
  const loading = ref(false)

  // Computed
  const totalCount = computed(() => transactions.value.length)

  // Métodos
  async function fetchTransactions() {
    loading.value = true
    // ... lógica
    loading.value = false
  }

  return {
    transactions,
    loading,
    totalCount,
    fetchTransactions
  }
}
```

### Stores (Pinia)

```typescript
// app/stores/clients.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Client } from '~/types/shared/Client'

export const useClientsStore = defineStore('clients', () => {
  // Estado
  const clients = ref<Client[]>([])
  const selectedClientId = ref<string | null>(null)

  // Getters
  const selectedClient = computed(() =>
    clients.value.find(c => c.id === selectedClientId.value)
  )

  // Actions
  async function fetchClients() {
    // ... lógica
  }

  return {
    clients,
    selectedClientId,
    selectedClient,
    fetchClients
  }
})
```

---

## 5) Server API (Nitro)

```typescript
// server/api/calculations/coupon.get.ts
import { defineEventHandler, getQuery } from 'h3'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  
  // Validação e lógica
  
  return {
    result: calculatedValue
  }
})
```

---

## 6) Imports Explícitos

**Sempre usar imports explícitos** para cada ficheiro, evitando auto-imports quando possível para maior clareza:

```typescript
// ✅ Preferido
import { ref, computed, watch } from 'vue'
import { useSupabaseClient } from '#imports'

// ⚠️ Evitar depender apenas de auto-imports em ficheiros complexos
```
