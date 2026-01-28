# Design: Migrar useClients para Store Pinia

## Visão Geral

Este documento descreve o design técnico para migrar o composable `useClients` para uma store Pinia, seguindo os padrões estabelecidos pelas stores existentes (`userProfile.ts` e `brokers.ts`).

## Arquitetura

### Estrutura da Store

```
stores/
└── clients.ts          # Nova store Pinia para gerenciar clientes
```

### Fluxo de Dados

```
Componente → Store Action → Supabase API → Store State → Componente (reativo)
```

**Benefícios**:
- Estado centralizado e reativo
- Cache automático
- Eliminação de chamadas duplicadas à API
- Sincronização automática entre componentes

## Componentes e Interfaces

### Store State

```typescript
interface ClientsState {
  clients: Client[]      // Lista de clientes do gestor
  loading: boolean       // Indica se está carregando
  error: string | null   // Mensagem de erro, se houver
  initialized: boolean   // Flag para cache (evita recargas)
}
```

### Store Actions

```typescript
// Buscar clientes (com cache inteligente)
async fetchClients(force?: boolean): Promise<void>

// Criar novo cliente
async createClient(clientData: Omit<Client, 'id' | 'gestor_id' | 'created_at'>): Promise<Client | null>

// Atualizar cliente existente
async updateClient(id: number, updates: Partial<Client>): Promise<Client | null>

// Deletar cliente
async deleteClient(id: number): Promise<boolean>

// Limpar estado (logout)
reset(): void
```

### Store Getters

```typescript
// Clientes ordenados alfabeticamente por nome
sortedClients: ComputedRef<Client[]>

// Buscar cliente por ID
getClientById: (id: number) => Client | undefined

// Verificar se há clientes
hasClients: ComputedRef<boolean>
```

## Modelo de Dados

### Tipo Client (já existente)

```typescript
// ~~/shared/types/Client.ts
export interface Client {
  id: number
  gestor_id: string
  nome: string
  email: string | null
  telefone: string | null
  documento: string | null
  observacoes: string | null
  created_at: string
}
```

### Tabela Supabase

```sql
-- Tabela: clientes
-- Colunas: id, gestor_id, nome, email, telefone, documento, observacoes, created_at
-- RLS: Gestor só acessa seus próprios clientes
```

## Tratamento de Erros

### Estratégia

1. **Captura**: Todos os erros são capturados nas actions
2. **Log**: Erros são logados no console para debug
3. **Estado**: Mensagem de erro é armazenada em `state.error`
4. **Retorno**: Actions retornam `null` ou `false` em caso de erro
5. **UI**: Componentes verificam retorno e exibem toast apropriado

### Exemplos

```typescript
// Erro ao buscar
catch (err) {
  console.error('Erro ao buscar clientes:', err)
  this.error = 'Não foi possível carregar os clientes'
}

// Erro ao criar
catch (err) {
  console.error('Erro ao criar cliente:', err)
  this.error = 'Não foi possível criar o cliente'
  return null
}
```

## Estratégia de Cache

### Implementação

1. **Flag `initialized`**: Indica se dados já foram carregados
2. **Verificação**: `fetchClients()` verifica flag antes de buscar
3. **Force reload**: Parâmetro `force` permite ignorar cache
4. **Atualização local**: CRUD atualiza array local sem refetch

### Fluxo

```
fetchClients() chamado
  ↓
initialized === true && !force?
  ↓ SIM          ↓ NÃO
  Return      Buscar API
                ↓
            Atualizar state
                ↓
            initialized = true
```

### Atualização Local

```typescript
// Criar: adiciona ao array
this.clients.push(newClient)

// Atualizar: modifica item existente
const index = this.clients.findIndex(c => c.id === id)
this.clients[index] = { ...this.clients[index], ...updates }

// Deletar: remove do array
this.clients = this.clients.filter(c => c.id !== id)
```

## Migração de Componentes

### Padrão de Migração

**Antes (composable)**:
```typescript
import { useClients } from '~/composables/settings/useClients'
const { clients, loading, fetchClients } = useClients()
```

**Depois (store)**:
```typescript
import { useClientsStore } from '~~/stores/clients'
const clientsStore = useClientsStore()
const { clients, loading } = storeToRefs(clientsStore)
```

### Componentes a Migrar

1. **settings.vue**
   - Trocar `useClients()` por `useClientsStore()`
   - Usar `clientsStore.deleteClient()` diretamente
   - Remover chamadas a `refreshClients()` (reatividade automática)

2. **ClientForm.vue**
   - Trocar `useClients()` por `useClientsStore()`
   - Usar `storeToRefs()` para `loading` e `error`
   - Remover eventos `clientCreated`/`clientUpdated` (opcional)

3. **ClientSelect.vue**
   - Trocar `useClients()` por `useClientsStore()`
   - Remover flag `clientsLoaded` (store já tem cache)
   - Simplificar lógica de carregamento

4. **ClientsList.vue**
   - Trocar `useClients()` por `useClientsStore()`
   - Remover método `refreshClients()` exposto
   - Remover `onMounted` (carregar sob demanda)

### Simplificações Possíveis

- **Remover refs**: Não precisa mais de `accountsListRef.value?.refreshAccounts()`
- **Remover eventos**: Store atualiza automaticamente, eventos são opcionais
- **Remover cache manual**: Store gerencia cache internamente

## Integração com Autenticação

### Logout

```typescript
// No composable useAuth ou onde logout é gerenciado
import { useClientsStore } from '~~/stores/clients'

async function logout() {
  const clientsStore = useClientsStore()
  
  // Limpar store
  clientsStore.reset()
  
  // Logout do Supabase
  await supabase.auth.signOut()
  
  // Redirecionar
  navigateTo('/login')
}
```

### Inicialização

A store **não** carrega dados automaticamente. Componentes devem chamar `fetchClients()` quando necessário:

```typescript
// Em ClientsList.vue
onMounted(async () => {
  await clientsStore.fetchClients()
})
```

## Padrões de Código

### Imports

```typescript
// Store
import { useClientsStore } from '~~/stores/clients'

// Tipos
import type { Client } from '~~/shared/types/Client'
import type { Database } from '~/types/database.types'

// Pinia helpers
import { storeToRefs } from 'pinia'
```

### Uso da Store

```typescript
// Obter store
const clientsStore = useClientsStore()

// Extrair estado reativo
const { clients, loading, error } = storeToRefs(clientsStore)

// Chamar actions
await clientsStore.fetchClients()
const newClient = await clientsStore.createClient(data)
```

### Tipagem Supabase

```typescript
type ClientRow = Database['public']['Tables']['clientes']['Row']
type ClientInsert = Database['public']['Tables']['clientes']['Insert']
type ClientUpdate = Database['public']['Tables']['clientes']['Update']
```

## Considerações de Performance

### Otimizações

1. **Cache**: Evita múltiplas chamadas à API
2. **Atualização local**: CRUD não refaz fetch completo
3. **Lazy loading**: Dados carregados apenas quando necessário
4. **Reatividade**: Vue atualiza apenas componentes afetados

### Métricas Esperadas

- **Redução de chamadas API**: ~70% (cache elimina recargas)
- **Tempo de resposta**: Instantâneo para operações em cache
- **Sincronização**: Automática entre componentes

## Testes

### Cenários de Teste

1. **Buscar clientes**
   - Primeira chamada busca da API
   - Segunda chamada usa cache
   - Force reload ignora cache

2. **Criar cliente**
   - Cliente adicionado ao array local
   - Componentes atualizam automaticamente

3. **Atualizar cliente**
   - Cliente modificado no array local
   - Mudanças refletidas em todos os componentes

4. **Deletar cliente**
   - Cliente removido do array local
   - Listas atualizam automaticamente

5. **Logout**
   - Estado limpo corretamente
   - Próximo login recarrega dados

### Testes Manuais

1. Abrir página de settings
2. Criar novo cliente
3. Verificar se aparece na lista sem refresh
4. Editar cliente
5. Verificar se mudanças aparecem imediatamente
6. Abrir ClientSelect em outro componente
7. Verificar se cliente aparece sem nova chamada API
8. Deletar cliente
9. Verificar se desaparece de todos os lugares
10. Fazer logout e login
11. Verificar se dados são recarregados

## Riscos e Mitigações

### Risco 1: Quebrar funcionalidades existentes
**Mitigação**: Migrar componente por componente, testar cada um

### Risco 2: Estado inconsistente após erro
**Mitigação**: Tratamento robusto de erros, não modificar state em caso de falha

### Risco 3: Cache desatualizado
**Mitigação**: Atualização local após CRUD, opção de force reload

### Risco 4: Múltiplas instâncias da store
**Mitigação**: Pinia garante singleton, usar sempre `useClientsStore()`

## Cronograma de Implementação

1. **Criar store** (`stores/clients.ts`)
2. **Migrar ClientsList** (componente mais simples)
3. **Migrar ClientSelect** (testar cache)
4. **Migrar ClientForm** (testar CRUD)
5. **Migrar settings.vue** (orquestração)
6. **Integrar com logout** (limpeza de estado)
7. **Remover composable antigo** (após validação)
8. **Testes finais** (todos os cenários)

## Referências

- Store existente: `stores/userProfile.ts`
- Store existente: `stores/brokers.ts`
- Composable atual: `app/composables/settings/useClients.ts`
- Documentação Pinia: https://pinia.vuejs.org/
