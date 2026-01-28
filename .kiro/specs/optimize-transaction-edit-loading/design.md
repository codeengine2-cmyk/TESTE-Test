# Design Document: Otimização do Carregamento de Edição de Transações

## Overview

Este documento descreve a arquitetura e implementação para otimizar o carregamento do formulário de edição de transações. O objetivo principal é **carregar instantaneamente** os dados da transação através de:

1. Supressão de recálculos automáticos durante carregamento inicial
2. Uso de valores já armazenados na transação (juros corridos, comissões)
3. Carregamento paralelo de dados do Supabase
4. Remoção de `nextTick()` desnecessários
5. **Fase 3**: Eliminação de chamadas ao Supabase usando dados já incluídos na transação

## Architecture

### Fluxo Atual (Problemático) - Fase 1

```mermaid
sequenceDiagram
    participant U as Utilizador
    participant T as TransactionsTable
    participant F as TransactionForm
    participant L as FormLoader
    participant A as AccruedInterest
    participant C as Commissions
    participant S as Supabase/API

    U->>T: Clica "Editar"
    T->>F: Abre drawer com transaction
    F->>L: loadTransactionData()
    L->>S: Busca conta custódia (await)
    S-->>L: Dados conta
    L->>L: await nextTick()
    L->>S: Busca ativo (await)
    S-->>L: Dados ativo
    L->>L: await nextTick()
    Note over L,F: Define asset.value
    F->>A: Watch dispara automaticamente
    A->>S: API juros corridos (DESNECESSÁRIO!)
    F->>C: Watch dispara automaticamente
    C->>S: API comissões (DESNECESSÁRIO!)
    Note over U,S: Chamadas desnecessárias às APIs!
```

### Fluxo Atual (Problemático) - Fase 2

```mermaid
sequenceDiagram
    participant U as Utilizador
    participant F as TransactionForm
    participant L as FormLoader
    participant E as ExchangeRate
    participant S as Supabase

    Note over F: onMounted: loadAccounts()
    F->>S: Busca contas de custódia
    S-->>F: Dados contas
    Note over F: Watch espera accounts.length > 0
    F->>L: loadTransactionData()
    L->>S: Busca ativo (v_ti_ativos_resumo)
    S-->>L: Dados ativo com moeda
    Note over L,F: Define asset.value
    F->>E: Watch [asset, settlementDate] dispara
    E->>S: getAssetCurrency() - DUPLICADO!
    S-->>E: Dados moeda (já tinha no ativo!)
    Note over U,S: Chamada duplicada ao Supabase!
```

### Fluxo Otimizado (Proposto) - Completo

```mermaid
sequenceDiagram
    participant U as Utilizador
    participant T as TransactionsTable
    participant F as TransactionForm
    participant L as FormLoader
    participant S as Supabase

    U->>T: Clica "Editar"
    T->>F: Abre drawer com transaction
    Note over F: isLoadingEdit = true
    F->>L: loadTransactionData()
    par Carregamento Paralelo
        L->>S: Busca conta custódia
        L->>S: Busca ativo (inclui moeda)
    end
    S-->>L: Dados conta + ativo + moeda
    Note over L,F: Define valores (watchers suprimidos)
    L->>F: Preenche juros/comissões dos valores armazenados
    L->>F: Preenche assetCurrencyCode diretamente
    Note over F: isLoadingEdit = false
    Note over F: Watchers reativados (mas não disparam pois dados já estão preenchidos)
    Note over U,S: Carregamento instantâneo!
```

### Fluxo Atual (Problemático) - Fase 3

```mermaid
sequenceDiagram
    participant U as Utilizador
    participant T as TransactionsTable
    participant F as TransactionForm
    participant A as Accounts
    participant L as FormLoader
    participant S as Supabase

    U->>T: Clica "Editar"
    T->>F: Abre drawer com transaction
    Note over F: onMounted: loadAccounts()
    F->>A: loadAccounts()
    A->>S: Busca acessos (ti_conta_custodia_acessos)
    S-->>A: IDs de acesso (~200ms)
    A->>S: Busca contas (ti_conta_custodia)
    S-->>A: Dados contas (~300ms)
    Note over F: Watch detecta accounts.length > 0
    F->>L: loadTransactionData()
    par Carregamento Paralelo
        L->>S: Busca conta custódia por número (~200ms)
        L->>S: Busca ativo (~200ms)
    end
    S-->>L: Dados
    Note over U,S: Total: ~900ms de espera!
```

### Fluxo Ideal (Proposto) - Fase 3

```mermaid
sequenceDiagram
    participant U as Utilizador
    participant T as TransactionsTable
    participant F as TransactionForm
    participant L as FormLoader

    U->>T: Clica "Editar"
    Note over T: Transação já inclui todos os dados necessários
    T->>F: Abre drawer com transaction (dados completos)
    Note over F: isLoadingEdit = true
    F->>L: loadTransactionData()
    Note over L: Usa dados da transação diretamente
    L->>F: Preenche conta_custodia_id
    L->>F: Preenche asset com dados incluídos
    L->>F: Preenche moeda, juros, comissões
    Note over F: isLoadingEdit = false
    Note over U,F: Carregamento instantâneo (<100ms)!
    Note over F: ZERO chamadas ao Supabase!
```

## Components and Interfaces

### 1. TransactionForm.vue (Modificações)

```typescript
// Flag de supressão para edição - evita recálculos durante carregamento
const isLoadingEdit = ref(false)

// Estado de moeda - preenchido diretamente pelo loader
const assetCurrencyCode = ref<string>('')
const exchangeRate = ref<number | null>(null)

// Passar flag para os composables
const { ... } = useTransactionFormAccruedInterest(asset, settlementDate, quantity, isLoadingEdit)
const { ... } = useTransactionFormCommissions(..., isLoadingEdit)

// Watch de moeda/taxa de câmbio - SUPRIMIR durante carregamento de edição
watch([asset, settlementDate], async ([newAsset, newDate]) => {
  // Ignorar durante carregamento de edição - dados já preenchidos pelo loader
  if (isLoadingEdit.value) return
  
  // ... lógica existente
})
```

### 2. useTransactionFormLoader.ts (Refatoração)

```typescript
interface LoaderOptions {
  isLoadingEdit: Ref<boolean>
}

// Interface para estado de moeda
interface CurrencyState {
  assetCurrencyCode: Ref<string>
  exchangeRate: Ref<number | null>
}

export const useTransactionFormLoader = (
  formState: FormState,
  context: LoaderContext,
  options: LoaderOptions,
  commissionsState?: CommissionsState,
  currencyState?: CurrencyState // Novo: estado de moeda
) => {
  const loadTransactionData = async (transaction: TransactionWithRelations) => {
    // Ativar flag de supressão ANTES de carregar
    options.isLoadingEdit.value = true
    
    try {
      // Carregar conta e ativo em PARALELO
      const [custodyData, assetData] = await Promise.all([
        fetchCustodyAccount(transaction),
        fetchAsset(transaction)
      ])
      
      // Preencher campos básicos
      // ...
      
      // Preencher código da moeda DIRETAMENTE do ativo carregado
      // Evita chamada adicional ao Supabase via getAssetCurrency()
      if (currencyState && assetData?.moeda_codigo) {
        currencyState.assetCurrencyCode.value = assetData.moeda_codigo
        // Taxa de câmbio pode ser carregada se necessário, mas não é crítico para edição
      }
      
      // Preencher juros corridos dos valores ARMAZENADOS
      if (transaction.juros_corridos_brutos !== null) {
        formState.accruedInterest.value = transaction.juros_corridos_brutos
        // ... outros campos de juros
      }
      
      // Preencher comissões dos valores ARMAZENADOS
      if (transaction.comissao_correctora !== null) {
        formState.commissions.value = {
          correctora: transaction.comissao_correctora,
          cevama: transaction.comissao_cevama || 0,
          bodiva: transaction.comissao_bodiva || 0,
          total: transaction.total_comissoes || 0
        }
        // ... outros campos de comissões
      }
    } finally {
      // Desativar flag de supressão APÓS carregar
      options.isLoadingEdit.value = false
    }
  }
  
  return { loadTransactionData }
}
```

### 3. useTransactionFormAccruedInterest.ts (Modificações)

```typescript
export const useTransactionFormAccruedInterest = (
  asset: Ref<AssetSelectOption | undefined>,
  settlementDate: Ref<Date | undefined>,
  quantity: Ref<string>,
  isLoadingEdit?: Ref<boolean> // Novo parâmetro opcional
) => {
  // Watch principal com verificação de flag
  watch([asset, settlementDate, quantity], () => {
    // Ignorar durante carregamento de edição
    if (isLoadingEdit?.value) return
    
    debounce(async () => {
      // ... lógica existente de cálculo
    }, 300)
  })
  
  // ... resto do código
}
```

### 4. useTransactionFormCommissions.ts (Modificações)

```typescript
export const useTransactionFormCommissions = (
  // ... parâmetros existentes
  isLoadingEdit?: Ref<boolean> // Novo parâmetro opcional
) => {
  // Watch principal com verificação de flag
  watch([custodyAccount, transactionType, asset, market, quantity, price, netAccruedInterest, date], () => {
    // Ignorar durante carregamento de edição
    if (isLoadingEdit?.value) return
    
    debounce(calculateCommissionsFromAPI, 300)
  })
  
  // ... resto do código
}
```

## Data Models

### TransactionWithRelations (Campos utilizados)

```typescript
interface TransactionWithRelations {
  // Campos básicos
  id: number
  conta_custodia: string
  ativo_id: number
  tipo_transacao: string
  mercado: string
  data_liquidacao: string
  quantidade: number
  preco: number
  
  // Campos de juros corridos (usar em vez de recalcular)
  juros_corridos_brutos: number | null
  iac: number | null
  juros_corridos_liquidos: number | null
  
  // Campos de comissões (usar em vez de recalcular)
  comissao_correctora: number | null
  comissao_cevama: number | null
  comissao_bodiva: number | null
  iva: number | null
  total_comissoes: number | null
  total_movimentar: number | null
}
```

### TransactionWithRelations (Fase 3 - Campos Expandidos)

Para eliminar chamadas ao Supabase durante edição, a view de transações deve incluir:

```typescript
interface TransactionWithRelations {
  // ... campos existentes ...
  
  // NOVOS: Campos de conta de custódia (evita busca por número)
  conta_custodia_id: number
  cliente_id: number | null  // ID do cliente associado à conta
  
  // NOVOS: Campos completos do ativo (evita busca v_ti_ativos_resumo)
  ativo_codigo: string
  ativo_nome: string | null
  ativo_tipo: string
  ativo_valor_nominal: number | null
  ativo_taxa_cupao: number | null
  ativo_periodicidade_cupao: string | null
  ativo_data_maturidade: string | null
  ativo_maturidade_em_anos: number | null
  
  // NOVOS: Campos de moeda (evita getAssetCurrency())
  moeda_codigo: string | null
  moeda_id: number | null
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Supressão de cálculos durante carregamento

*For any* transação carregada para edição, enquanto o flag `isLoadingEdit` estiver `true`, nenhuma chamada às APIs de cálculo de juros corridos ou comissões SHALL ser executada.

**Validates: Requirements 1.2, 3.2**

### Property 2: Preservação de valores armazenados

*For any* transação com valores de juros corridos e comissões armazenados, após o carregamento para edição, os valores exibidos no formulário SHALL ser iguais aos valores armazenados na transação (não recalculados).

**Validates: Requirements 1.3, 2.1, 2.2**

### Property 3: Recálculo após alteração do utilizador

*For any* alteração pelo utilizador em campos que afetam cálculos (quantidade, preço, ativo, data de liquidação), após o carregamento inicial estar completo (`isLoadingEdit = false`), os valores de juros corridos e comissões SHALL ser recalculados via API.

**Validates: Requirements 1.4, 2.3**

### Property 4: Supressão de chamadas de moeda durante carregamento

*For any* transação carregada para edição, enquanto o flag `isLoadingEdit` estiver `true`, o watch de moeda/taxa de câmbio SHALL ignorar a execução e não fazer chamadas ao Supabase.

**Validates: Requirements 4.1, 4.2**

### Property 5: Preenchimento direto do código de moeda

*For any* transação com ativo que possui moeda associada, após o carregamento para edição, o código da moeda SHALL ser preenchido diretamente pelo loader a partir dos dados do ativo, sem chamada adicional ao Supabase.

**Validates: Requirements 4.3, 4.4**

### Property 6: Carregamento instantâneo sem dependência de contas

*For any* transação carregada para edição, o loader SHALL iniciar o preenchimento do formulário imediatamente, sem esperar pelo carregamento de contas de custódia (`loadAccounts()`).

**Validates: Requirements 5.1, 5.4**

### Property 7: Zero chamadas ao Supabase com dados completos

*For any* transação que inclua todos os dados expandidos (conta_custodia_id, dados do ativo, moeda), o loader SHALL preencher o formulário completo sem fazer nenhuma chamada ao Supabase.

**Validates: Requirements 5.2, 5.3, 6.4**

## Error Handling

### Erros de Carregamento

1. **Falha na busca de conta de custódia ou ativo**
   - Continuar com os outros campos
   - Logar erro no console
   - Não bloquear o formulário

2. **Valores armazenados ausentes**
   - Se juros corridos ou comissões não existirem na transação, permitir que os watchers calculem após `isLoadingEdit = false`

## Testing Strategy

### Dual Testing Approach

Este projeto utiliza tanto testes unitários quanto testes baseados em propriedades (PBT) para garantir correção.

### Unit Tests

1. **Teste de flag de supressão**
   - Verificar que `isLoadingEdit` é `true` durante carregamento
   - Verificar que `isLoadingEdit` é `false` após carregamento

2. **Teste de carregamento paralelo**
   - Mock das chamadas Supabase
   - Verificar que ambas são iniciadas simultaneamente

3. **Teste de valores armazenados**
   - Verificar que valores de juros e comissões são preenchidos da transação

### Property-Based Tests

Utilizaremos **fast-check** como biblioteca de PBT para TypeScript/JavaScript.

Configuração: Cada teste de propriedade executará no mínimo **100 iterações**.

#### PBT 1: Supressão de cálculos durante carregamento

```typescript
// **Feature: optimize-transaction-edit-loading, Property 1: Supressão de cálculos durante carregamento**
// **Validates: Requirements 1.2, 3.2**
test.prop([transactionArbitrary])('não chama APIs de cálculo durante loading', async (transaction) => {
  const apiCalls: string[] = []
  // Mock APIs para rastrear chamadas
  // Carregar transação com isLoadingEdit = true
  // Verificar que apiCalls está vazio
})
```

#### PBT 2: Preservação de valores armazenados

```typescript
// **Feature: optimize-transaction-edit-loading, Property 2: Preservação de valores armazenados**
// **Validates: Requirements 1.3, 2.1, 2.2**
test.prop([transactionWithValuesArbitrary])('preserva valores armazenados', async (transaction) => {
  // Carregar transação
  // Verificar que valores exibidos === valores da transação
})
```

#### PBT 3: Recálculo após alteração

```typescript
// **Feature: optimize-transaction-edit-loading, Property 3: Recálculo após alteração do utilizador**
// **Validates: Requirements 1.4, 2.3**
test.prop([transactionArbitrary, fieldChangeArbitrary])('recalcula após alteração', async (transaction, change) => {
  // Carregar transação
  // Aguardar loading completar (isLoadingEdit = false)
  // Aplicar alteração
  // Verificar que API de cálculo foi chamada
})
```
