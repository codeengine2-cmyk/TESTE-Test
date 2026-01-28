# Implementation Plan: Migrar useClients para Store Pinia

## Visão Geral

Este plano detalha as tarefas para migrar o composable `useClients` para uma store Pinia, seguindo uma abordagem incremental que minimiza riscos e permite validação contínua.

---

## Tarefas

- [x] 1. Criar a store Pinia de clientes
  - Criar arquivo `stores/clients.ts` com estrutura base
  - Implementar state inicial (clients, loading, error, initialized)
  - Implementar action `fetchClients()` com cache inteligente
  - Implementar action `createClient()` com atualização local
  - Implementar action `updateClient()` com atualização local
  - Implementar action `deleteClient()` com atualização local
  - Implementar action `reset()` para limpeza de estado
  - Implementar getters (sortedClients, getClientById, hasClients)
  - Adicionar tipagem forte com tipos do Supabase
  - Adicionar tratamento de erros em todas as actions
  - _Requirements: 1.1, 1.2, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 6.1, 6.2, 6.3, 6.4, 8.1, 8.2, 8.3_

- [x] 2. Migrar ClientsList.vue para usar a store
  - Substituir import de `useClients` por `useClientsStore`
  - Usar `storeToRefs()` para extrair estado reativo
  - Remover método `refreshClients()` exposto (não mais necessário)
  - Simplificar `onMounted` para chamar `clientsStore.fetchClients()`
  - Testar carregamento inicial da lista
  - Testar estados de loading e empty
  - Verificar que edição e deleção ainda funcionam
  - _Requirements: 4.1, 4.2, 4.3, 7.1, 7.2_

- [x] 3. Migrar ClientSelect.vue para usar a store
  - Substituir import de `useClients` por `useClientsStore`
  - Usar `storeToRefs()` para extrair estado reativo
  - Remover flag local `clientsLoaded` (store já gerencia cache)
  - Simplificar lógica de `handleMenuOpen`
  - Simplificar watch do `modelValue`
  - Testar lazy loading ao abrir dropdown
  - Testar que não faz múltiplas chamadas à API
  - Verificar funcionamento em modo edição
  - _Requirements: 3.1, 3.2, 3.3, 4.1, 4.2, 7.3_

- [x] 4. Migrar ClientForm.vue para usar a store
  - Substituir import de `useClients` por `useClientsStore`
  - Usar `storeToRefs()` para extrair `loading` e `error`
  - Atualizar chamadas para `clientsStore.createClient()`
  - Atualizar chamadas para `clientsStore.updateClient()`
  - Manter emissão de eventos `clientCreated` e `clientUpdated` (opcional, mas mantém compatibilidade)
  - Testar criação de novo cliente
  - Testar edição de cliente existente
  - Verificar que lista atualiza automaticamente sem refresh manual
  - Testar tratamento de erros
  - _Requirements: 2.2, 2.3, 3.4, 4.1, 4.2, 4.3, 8.1, 8.4_

- [x] 5. Migrar settings.vue para usar a store
  - Substituir import de `useClients` por `useClientsStore`
  - Atualizar chamada para `clientsStore.deleteClient()`
  - Remover chamadas a `clientsListRef.value?.refreshClients()` (reatividade automática)
  - Simplificar handlers de eventos (opcional)
  - Testar deleção de cliente
  - Verificar que lista atualiza automaticamente
  - Testar fluxo completo: criar → editar → deletar
  - _Requirements: 2.4, 3.4, 4.1, 4.2, 4.3_

- [x] 6. Integrar store com sistema de logout
  - Identificar onde o logout é gerenciado (provavelmente `useAuth`)
  - Importar `useClientsStore` no local apropriado
  - Chamar `clientsStore.reset()` durante o processo de logout
  - Testar que estado é limpo após logout
  - Testar que dados são recarregados após novo login
  - Verificar que não há vazamento de dados entre sessões
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 7. Validação final e limpeza
  - Executar `npm run typecheck` e corrigir erros de tipo
  - Executar `npm run lint` e corrigir problemas de linting
  - Testar todos os cenários CRUD manualmente
  - Verificar performance no DevTools (redução de chamadas API)
  - Verificar que não há erros no console
  - Documentar mudanças se necessário
  - Remover arquivo `app/composables/settings/useClients.ts`
  - Atualizar status da spec para "completed"
  - _Requirements: 4.5, 6.1, 7.1, 7.2, 7.3_

---

## Notas de Implementação

### Ordem de Execução
As tarefas devem ser executadas na ordem listada. Cada tarefa deve ser completada e testada antes de prosseguir para a próxima.

### Testes Entre Tarefas
Após cada migração de componente (tarefas 2-5), execute testes manuais para garantir que:
- O componente funciona corretamente
- Não há erros no console
- A funcionalidade não foi quebrada

### Rollback
Se alguma tarefa causar problemas, é possível fazer rollback facilmente pois a migração é incremental. A store e o composable podem coexistir temporariamente.

### Cache e Performance
Após a tarefa 3, você deve notar redução significativa nas chamadas à API. Use o DevTools (Network tab) para verificar.

### Eventos vs Reatividade
As tarefas 4 e 5 mencionam manter eventos como opcional. Você pode:
- **Opção A**: Manter eventos para compatibilidade total
- **Opção B**: Remover eventos e confiar na reatividade da store (mais limpo)

Recomendação: Opção A inicialmente, depois refatorar para Opção B se desejar.

### TypeScript
Certifique-se de que todos os tipos estão corretos. Use:
```typescript
import type { Client } from '~~/shared/types/Client'
import type { Database } from '~/types/database.types'
```

### Aliases
Use os aliases corretos:
- `~~/stores/clients` para a store
- `~~/shared/types/Client` para tipos compartilhados
- `~/types/database.types` para tipos do Supabase

### Debugging
Se encontrar problemas:
1. Verifique o console do navegador
2. Use Vue DevTools para inspecionar o estado da store
3. Adicione `console.log` nas actions para rastrear fluxo
4. Verifique se RLS do Supabase está configurado corretamente
