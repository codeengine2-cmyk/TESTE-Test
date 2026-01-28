# Design Document - Loading States Optimization

## Overview

Este documento descreve o design para otimizar a experiência de carregamento nas páginas de Portfolio e Transações, eliminando o problema de EmptyState prematuro e as "piscadelas" durante o carregamento de dados. A solução utiliza skeletons do Nuxt UI, otimização de carregamento e gerenciamento adequado de estados.

## Architecture

### Componentes Principais

1. **Skeleton Components** - Placeholders visuais durante carregamento
   - `PortfolioSummarySkeleton.vue` - Skeleton para resumo do portfolio
   - `PortfolioTableSkeleton.vue` - Skeleton para tabela de saldos
   - `TransactionsSummarySkeleton.vue` - Skeleton para resumo de transações
   - `TransactionsTableSkeleton.vue` - Skeleton para tabela de transações

2. **Enhanced Composables** - Lógica de carregamento otimizada
   - `useOnboarding.ts` - Adicionar estado de loading explícito
   - `usePortfolio.ts` - Otimizar carregamento de dados
   - `useTransactions.ts` - Otimizar carregamento de dados

3. **Updated Pages** - Páginas com estados de carregamento
   - `portfolio.vue` - Integrar skeletons e estados
   - `transactions.vue` - Integrar skeletons e estados

## Components and Interfaces

### Skeleton Components

#### PortfolioSummarySkeleton.vue
```vue
<template>
  <div class="w-full mb-6 bg-gray-100/30 dark:bg-gray-800/50 border-t border-b border-gray-200 dark:border-gray-800 py-4">
    <div class="flex justify-end gap-6 px-4">
      <div v-for="i in 6" :key="i" class="flex flex-col items-start">
        <USkeleton class="h-3 w-24 mb-2" />
        <USkeleton class="h-6 w-32 mb-1" />
        <USkeleton class="h-3 w-20" />
      </div>
    </div>
  </div>
</template>
```

#### PortfolioTableSkeleton.vue
```vue
<template>
  <div class="w-full space-y-4">
    <!-- Controles superiores -->
    <div class="flex items-center justify-between px-4 py-3 border-b">
      <div class="flex items-center gap-2">
        <USkeleton class="h-8 w-32" />
        <USkeleton class="h-8 w-32" />
      </div>
      <div class="flex items-center gap-2">
        <USkeleton class="h-8 w-8" />
        <USkeleton class="h-8 w-8" />
      </div>
    </div>

    <!-- Tabela skeleton -->
    <div class="space-y-2">
      <div v-for="i in 5" :key="i" class="flex items-center gap-4 p-4 border-b">
        <USkeleton class="h-10 w-10 rounded-full" />
        <div class="flex-1 space-y-2">
          <USkeleton class="h-4 w-full" />
          <USkeleton class="h-3 w-3/4" />
        </div>
      </div>
    </div>

    <!-- Paginação skeleton -->
    <div class="flex items-center justify-between pt-4">
      <USkeleton class="h-8 w-24" />
      <USkeleton class="h-8 w-64" />
    </div>
  </div>
</template>
```

#### TransactionsSummarySkeleton.vue
```vue
<template>
  <div class="w-full mb-4 bg-gray-100/20 dark:bg-gray-800/30 border-t border-b py-3">
    <div class="flex justify-start gap-12 px-4">
      <div v-for="i in 2" :key="i" class="flex flex-col gap-2 flex-1">
        <USkeleton class="h-5 w-20 mb-2" />
        <div class="flex gap-8">
          <div v-for="j in 3" :key="j" class="flex flex-col">
            <USkeleton class="h-3 w-16 mb-1" />
            <USkeleton class="h-5 w-24" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
```

#### TransactionsTableSkeleton.vue
```vue
<template>
  <div class="w-full space-y-4">
    <!-- Header skeleton -->
    <div class="flex justify-between items-center">
      <USkeleton class="h-10 w-64" />
      <div class="flex items-center gap-2">
        <USkeleton class="h-10 w-10" />
        <USkeleton class="h-10 w-40" />
      </div>
    </div>

    <!-- Tabela skeleton -->
    <div class="space-y-2">
      <div v-for="i in 10" :key="i" class="flex items-center gap-4 p-4 border-b">
        <div class="flex-1 space-y-2">
          <USkeleton class="h-4 w-full" />
          <USkeleton class="h-3 w-2/3" />
        </div>
      </div>
    </div>

    <!-- Paginação skeleton -->
    <div class="flex items-center justify-between pt-4">
      <USkeleton class="h-8 w-24" />
      <USkeleton class="h-8 w-64" />
    </div>
  </div>
</template>
```

### Enhanced Composables

#### useOnboarding.ts
```typescript
export const useOnboarding = () => {
  const { fetchAccounts } = useCustodyAccounts()
  const { getAllTransactionsDetail } = useTransactions()
  const user = useSupabaseUser()

  const hasAccounts = ref(false)
  const hasTransactions = ref(false)
  const loading = ref(false)
  const checked = ref(false) // Novo: indica se já verificou

  const checkOnboardingStatus = async () => {
    if (!user.value) {
      hasAccounts.value = false
      hasTransactions.value = false
      checked.value = true
      return
    }

    loading.value = true
    checked.value = false
    
    try {
      const [accounts, transactions] = await Promise.all([
        fetchAccounts(),
        getAllTransactionsDetail()
      ])

      hasAccounts.value = accounts.length > 0
      hasTransactions.value = transactions.length > 0
    } catch (error) {
      console.error('Erro ao verificar status de onboarding:', error)
      hasAccounts.value = false
      hasTransactions.value = false
    } finally {
      loading.value = false
      checked.value = true
    }
  }

  const needsOnboarding = computed(() => {
    return checked.value && (!hasAccounts.value || !hasTransactions.value)
  })

  const emptyStateType = computed(() => {
    if (!checked.value) return null
    
    if (!hasAccounts.value) {
      return 'no-accounts-and-transactions'
    } else if (!hasTransactions.value) {
      return 'no-transactions'
    }
    return null
  })

  return {
    hasAccounts,
    hasTransactions,
    loading,
    checked,
    needsOnboarding,
    emptyStateType,
    checkOnboardingStatus
  }
}
```

### Updated Pages

#### portfolio.vue
```vue
<template>
  <UContainer class="py-8">
    <div class="mb-8">
      <h1 class="text-2xl font-bold text-default">Portfolio</h1>
    </div>

    <!-- Loading State -->
    <template v-if="loading || !checked">
      <PortfolioSummarySkeleton />
      <PortfolioTableSkeleton />
    </template>

    <!-- Empty State -->
    <EmptyState
      v-else-if="needsOnboarding && emptyStateType"
      :type="emptyStateType"
      :has-accounts="hasAccounts"
      @action="handleEmptyStateAction"
    />

    <!-- Conteúdo Principal -->
    <template v-else>
      <div class="mb-6">
        <PortfolioSummary />
      </div>
      <div class="space-y-6">
        <PortfolioTable ref="portfolioTable" @open-filters="openFilters" />
      </div>
    </template>

    <!-- Drawer de Filtros -->
    <Teleport to="body">
      <UDrawer
        v-model:open="isFiltersOpen"
        title="Filtros de Colunas"
        description="Selecione as colunas que deseja visualizar na tabela"
        direction="right"
        :handle="false"
      >
        <template #content>
          <PortfolioColumnFilters
            v-if="portfolioTable?.visibleColumns"
            :visible-columns="portfolioTable.visibleColumns"
            @update:visible-columns="updateVisibleColumns"
            @close="isFiltersOpen = false"
          />
        </template>
      </UDrawer>
    </Teleport>
  </UContainer>
</template>
```

#### transactions.vue
```vue
<template>
  <div class="bg-default">
    <UContainer class="py-8">
      <h1 class="text-2xl font-bold text-default mb-8">Transações</h1>

      <!-- Loading State -->
      <template v-if="loading || !checked">
        <TransactionsSummarySkeleton />
        <TransactionsTableSkeleton />
      </template>

      <!-- Empty State -->
      <EmptyState
        v-else-if="needsOnboarding && emptyStateType"
        :type="emptyStateType"
        :has-accounts="hasAccounts"
        @action="handleEmptyStateAction"
      />

      <!-- Tabela de Transações -->
      <TransactionsTable
        v-else
        ref="tableRef"
        @new-transaction="openNewTransaction"
        @edit-transaction="openEditTransaction"
        @delete-transaction="handleDeleteTransaction"
        @open-filters="openFilters"
      />
    </UContainer>

    <!-- Drawers... -->
  </div>
</template>
```

## Data Models

### Loading State
```typescript
interface LoadingState {
  loading: boolean      // Indica se está carregando
  checked: boolean      // Indica se já verificou os dados
  error: Error | null   // Erro se houver
}
```

### Onboarding State
```typescript
interface OnboardingState {
  hasAccounts: boolean
  hasTransactions: boolean
  loading: boolean
  checked: boolean
  needsOnboarding: boolean
  emptyStateType: 'no-accounts' | 'no-transactions' | 'no-accounts-and-transactions' | null
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Loading state shows skeletons instead of EmptyState
*For any* onboarding state where loading is true or checked is false, the system should render skeleton components and not render the EmptyState component
**Validates: Requirements 2.1**

### Property 2: Authenticated user triggers data loading
*For any* user state transition from unauthenticated to authenticated, the system should immediately call checkOnboardingStatus
**Validates: Requirements 3.1**

### Property 3: Parallel data fetching
*For any* onboarding check, when multiple data sources are needed (accounts and transactions), the system should fetch them in parallel using Promise.all
**Validates: Requirements 3.3**

### Property 4: Loading state disables interactions
*For any* component state where loading is true, interactive elements that depend on data should be disabled or non-interactive
**Validates: Requirements 4.4**



## Error Handling

### Error States

1. **Network Errors**
   - Exibir mensagem de erro clara
   - Fornecer botão de retry
   - Não mostrar EmptyState em caso de erro

2. **Authentication Errors**
   - Redirecionar para login se sessão expirar
   - Limpar estados de dados

3. **Data Loading Errors**
   - Capturar erros em try/catch
   - Logar erros no console para debug
   - Exibir mensagem amigável ao usuário

### Error Component

```vue
<template>
  <div class="flex flex-col items-center justify-center py-12">
    <UIcon name="i-lucide-alert-triangle" class="w-12 h-12 text-error mb-4" />
    <h3 class="text-lg font-semibold mb-2">Erro ao carregar dados</h3>
    <p class="text-sm text-gray-500 mb-4">{{ errorMessage }}</p>
    <UButton @click="retry" label="Tentar Novamente" />
  </div>
</template>
```

## Testing Strategy

### Unit Tests

1. **useOnboarding Composable**
   - Testar que `checked` inicia como `false`
   - Testar que `loading` é `true` durante verificação
   - Testar que `checked` é `true` após verificação
   - Testar estados de `needsOnboarding` e `emptyStateType`

2. **Skeleton Components**
   - Testar que USkeleton é usado
   - Testar estrutura de layout
   - Testar que props são passadas corretamente

3. **Page Components**
   - Testar renderização condicional baseada em estados
   - Testar que skeletons aparecem durante loading
   - Testar que EmptyState aparece apenas quando apropriado
   - Testar que dados aparecem quando carregados

### Property-Based Tests

Usar **fast-check** para TypeScript/JavaScript property-based testing.

1. **Property 1: Loading state shows skeletons**
   - Gerar estados aleatórios de loading/checked
   - Verificar que skeletons são renderizados quando loading=true ou checked=false
   - Verificar que EmptyState não é renderizado nesses casos

2. **Property 2: Authenticated user triggers loading**
   - Gerar transições de estado de usuário
   - Verificar que checkOnboardingStatus é chamado quando user muda de null para objeto

3. **Property 3: Parallel fetching**
   - Verificar que fetchAccounts e getAllTransactionsDetail são chamados simultaneamente
   - Verificar que Promise.all é usado

4. **Property 4: Loading disables interactions**
   - Gerar estados de loading
   - Verificar que botões/interações estão desabilitados quando loading=true

### Integration Tests

1. **Portfolio Page Flow**
   - Carregar página → Ver skeletons → Ver dados
   - Carregar página sem contas → Ver EmptyState correto
   - Carregar página com erro → Ver mensagem de erro

2. **Transactions Page Flow**
   - Carregar página → Ver skeletons → Ver dados
   - Carregar página sem transações → Ver EmptyState correto
   - Carregar página com erro → Ver mensagem de erro

## Performance Considerations

### Optimization Strategies

1. **Parallel Data Loading**
   - Usar `Promise.all` para requisições simultâneas
   - Reduzir tempo total de carregamento

2. **Skeleton Dimensions**
   - Skeletons devem ter dimensões similares aos componentes finais
   - Prevenir layout shift durante transição

3. **Lazy Loading**
   - Componentes pesados podem ser lazy loaded
   - Usar `defineAsyncComponent` quando apropriado

4. **Caching**
   - Considerar cache de dados no composable
   - Evitar requisições desnecessárias

### Performance Metrics

- **Time to Interactive (TTI)**: Tempo até interface estar interativa
- **Cumulative Layout Shift (CLS)**: Medir estabilidade visual
- **First Contentful Paint (FCP)**: Tempo até primeiro conteúdo

## Implementation Notes

### Nuxt UI Components Used

- **USkeleton**: Componente de placeholder
- **UButton**: Botões com estados de loading
- **UIcon**: Ícones para estados de erro
- **UDrawer**: Drawers para filtros
- **UTable**: Tabelas com estados de loading

### Vue 3 Features

- **Composition API**: Usar `ref`, `computed`, `watch`
- **Teleport**: Para drawers e modals
- **Suspense**: Considerar para componentes assíncronos

### SSR Considerations

- Skeletons devem funcionar tanto no servidor quanto no cliente
- Estados de loading devem ser hidratados corretamente
- Evitar flash de conteúdo não autenticado (FOUC)

## Migration Path

### Phase 1: Create Skeleton Components
1. Criar componentes de skeleton para Portfolio e Transações
2. Testar skeletons isoladamente

### Phase 2: Update Composables
1. Adicionar campo `checked` ao useOnboarding
2. Atualizar lógica de `needsOnboarding` e `emptyStateType`
3. Adicionar tratamento de erros

### Phase 3: Update Pages
1. Integrar skeletons nas páginas
2. Atualizar lógica de renderização condicional
3. Testar fluxos completos

### Phase 4: Testing & Refinement
1. Escrever testes unitários e de propriedade
2. Testar performance e layout shift
3. Ajustar dimensões de skeletons se necessário
