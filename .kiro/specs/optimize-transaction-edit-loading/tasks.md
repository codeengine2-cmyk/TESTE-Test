# Implementation Plan

## Fase 1 - Otimizações Base (Concluídas)

- [x] 1. Adicionar flag de supressão ao TransactionForm
  - [x] 1.1 Criar ref `isLoadingEdit` no TransactionForm.vue
    - Adicionar `const isLoadingEdit = ref(false)` no script setup
    - _Requirements: 1.2, 3.2_

- [x] 2. Modificar useTransactionFormAccruedInterest para suprimir watchers
  - [x] 2.1 Adicionar parâmetro isLoadingEdit ao composable
    - Aceitar `isLoadingEdit?: Ref<boolean>` como parâmetro opcional
    - Verificar flag no início do watch principal
    - Retornar imediatamente se `isLoadingEdit.value === true`
    - _Requirements: 1.2, 3.2_
  - [x] 2.2 Atualizar TransactionForm para passar isLoadingEdit
    - Passar ref `isLoadingEdit` para o composable useTransactionFormAccruedInterest
    - _Requirements: 1.2_

- [x] 3. Modificar useTransactionFormCommissions para suprimir watchers
  - [x] 3.1 Adicionar parâmetro isLoadingEdit ao composable
    - Aceitar `isLoadingEdit?: Ref<boolean>` como parâmetro opcional
    - Verificar flag no início do watch principal
    - Retornar imediatamente se `isLoadingEdit.value === true`
    - _Requirements: 1.2, 3.2_
  - [x] 3.2 Atualizar TransactionForm para passar isLoadingEdit
    - Passar ref `isLoadingEdit` para o composable useTransactionFormCommissions
    - _Requirements: 1.2_

- [x] 4. Refatorar useTransactionFormLoader para carregamento otimizado
  - [x] 4.1 Aceitar isLoadingEdit como parâmetro e controlar o flag
    - Aceitar `isLoadingEdit: Ref<boolean>` nas options
    - Definir `isLoadingEdit = true` no início do carregamento
    - Definir `isLoadingEdit = false` no finally (após carregamento)
    - _Requirements: 1.2, 1.4, 3.2, 3.4_
  - [x] 4.2 Implementar carregamento paralelo com Promise.all
    - Buscar conta de custódia e ativo em paralelo
    - Remover `await nextTick()` desnecessários
    - _Requirements: 3.1_
  - [x] 4.3 Carregar valores de comissões armazenados da transação
    - Verificar se transação tem valores de comissões
    - Preencher campos de comissões diretamente sem chamar API
    - Preencher displays formatados
    - _Requirements: 1.3, 2.2, 3.3_
  - [x] 4.4 Atualizar TransactionForm para passar isLoadingEdit ao loader
    - Passar ref `isLoadingEdit` nas options do useTransactionFormLoader
    - _Requirements: 3.2_

- [x] 5. Checkpoint - Verificar integração
  - Ensure all tests pass, ask the user if questions arise.

## Fase 2 - Otimizações de Moeda e Taxa de Câmbio

- [x] 6. Suprimir watch de moeda/taxa de câmbio durante carregamento
  - [x] 6.1 Adicionar verificação de isLoadingEdit no watch de moeda
    - No watch `[asset, settlementDate]`, verificar `if (isLoadingEdit.value) return`
    - Evitar chamada a `getAssetCurrency()` durante carregamento de edição
    - _Requirements: 4.1, 4.2_

- [x] 7. Preencher código de moeda diretamente no loader
  - [x] 7.1 Aceitar estado de moeda como parâmetro no loader
    - Adicionar interface `CurrencyState` com `assetCurrencyCode` e `exchangeRate`
    - Aceitar `currencyState?: CurrencyState` como parâmetro opcional
    - _Requirements: 4.3_
  - [x] 7.2 Preencher assetCurrencyCode a partir dos dados do ativo
    - Usar `assetData.moeda_codigo` do resultado da query do ativo
    - Preencher `currencyState.assetCurrencyCode.value` diretamente
    - _Requirements: 4.3, 4.4_
  - [x] 7.3 Atualizar TransactionForm para passar estado de moeda ao loader
    - Passar refs `assetCurrencyCode` e `exchangeRate` ao loader
    - _Requirements: 4.3_

- [ ] 8. Checkpoint - Verificar otimizações de moeda
  - Ensure all tests pass, ask the user if questions arise.

## Fase 3 - Eliminação de Chamadas ao Supabase

- [-] 9. Expandir view de transações para incluir dados completos
  - [x] 9.1 Adicionar campos de conta de custódia à view
    - Adicionar `conta_custodia_id` (ID numérico da conta)
    - Adicionar `cliente_id` (ID do cliente associado à conta, se existir)
    - _Requirements: 6.1, 6.3_
  - [x] 9.2 Adicionar campos completos do ativo à view
    - Adicionar `ativo_codigo`, `ativo_nome`, `ativo_tipo`
    - Adicionar `ativo_valor_nominal`, `ativo_taxa_cupao`, `ativo_periodicidade_cupao`
    - Adicionar `ativo_data_maturidade`, `ativo_maturidade_em_anos`
    - _Requirements: 6.2_
  - [x] 9.3 Adicionar campos de moeda à view
    - Adicionar `moeda_codigo`, `moeda_id`
    - _Requirements: 6.2_

- [x] 10. Atualizar tipo TransactionWithRelations
  - [x] 10.1 Adicionar novos campos ao tipo
    - Adicionar campos de conta: `conta_custodia_id`, `cliente_id`
    - Adicionar campos de ativo: `ativo_codigo`, `ativo_nome`, etc.
    - Adicionar campos de moeda: `moeda_codigo`, `moeda_id`
    - _Requirements: 6.1, 6.2_

- [x] 11. Refatorar loader para usar dados da transação diretamente
  - [x] 11.1 Remover busca de conta de custódia ao Supabase
    - Usar `transaction.conta_custodia_id` diretamente
    - Usar `transaction.cliente_id` para detectar transação de cliente
    - _Requirements: 5.2, 6.4_
  - [x] 11.2 Remover busca de ativo ao Supabase
    - Construir `AssetSelectOption` a partir dos campos `ativo_*` da transação
    - _Requirements: 5.3, 6.4_
  - [x] 11.3 Usar moeda da transação diretamente
    - Usar `transaction.moeda_codigo` em vez de buscar do ativo
    - _Requirements: 5.3, 6.4_

- [x] 12. Remover dependência de loadAccounts para edição
  - [x] 12.1 Modificar watch de carregamento
    - Remover condição `accounts.length > 0` para modo de edição
    - Iniciar carregamento imediatamente quando `props.transaction` existe
    - _Requirements: 5.1, 5.4_
  - [x] 12.2 Carregar contas em paralelo (não bloqueante)
    - Manter `loadAccounts()` para popular dropdown, mas não bloquear edição
    - _Requirements: 5.1_

- [ ] 13. Checkpoint - Verificar carregamento instantâneo
  - Ensure all tests pass, ask the user if questions arise.
  - Verificar que o formulário carrega em menos de 100ms

## Fase 4 - Correções de Bugs de Exibição

- [x] 14. Corrigir exibição do dropdown de conta de custódia
  - [x] 14.1 Adicionar item temporário ao dropdown durante carregamento
    - Quando `custodyAccount` tem valor mas `custodyAccounts` está vazio, adicionar item com dados da transação
    - Usar `transaction.conta_custodia` (número da conta) e `transaction.correctora` para label
    - _Requirements: 7.1, 7.2_
  - [x] 14.2 Garantir que a seleção é mantida quando contas são carregadas
    - Verificar que o ID da conta corresponde ao item correto após carregamento
    - _Requirements: 7.2, 7.3_

- [x] 15. Corrigir timing de exibição de juros corridos
  - [x] 15.1 Garantir que valores de juros são preenchidos antes de desativar flag
    - Verificar ordem de preenchimento no loader
    - Garantir que `accruedInterestDisplay` é preenchido antes de `isLoadingEdit = false`
    - _Requirements: 8.1_

- [x] 16. Corrigir timing de exibição de comissões
  - [x] 16.1 Garantir que valores de comissões são preenchidos antes de desativar flag
    - Verificar ordem de preenchimento no loader
    - Garantir que todos os displays de comissões são preenchidos antes de `isLoadingEdit = false`
    - _Requirements: 8.2_
  - [x] 16.2 Verificar se watch de comissões não está a recalcular após carregamento
    - Adicionar logs de debug para verificar se watch dispara após `isLoadingEdit = false`
    - Ajustar condição de supressão se necessário
    - _Requirements: 8.3_

- [ ] 17. Checkpoint - Verificar correções de exibição
  - Ensure all tests pass, ask the user if questions arise.
  - Verificar que dropdown mostra nome correto da conta
  - Verificar que juros e comissões aparecem imediatamente sem "piscar"

## Tarefas Opcionais de Testes

- [ ]* 18. Write property test for loading state suppression
  - **Property 1: Supressão de cálculos durante carregamento**
  - **Validates: Requirements 1.2, 3.2**

- [ ]* 19. Write property test for stored values preservation
  - **Property 2: Preservação de valores armazenados**
  - **Validates: Requirements 1.3, 2.1, 2.2**

- [ ]* 20. Write property test for recalculation after user changes
  - **Property 3: Recálculo após alteração do utilizador**
  - **Validates: Requirements 1.4, 2.3**

- [ ]* 21. Write property test for currency watch suppression
  - **Property 4: Supressão de chamadas de moeda durante carregamento**
  - **Validates: Requirements 4.1, 4.2**

- [ ]* 22. Write property test for direct currency code filling
  - **Property 5: Preenchimento direto do código de moeda**
  - **Validates: Requirements 4.3, 4.4**

- [ ]* 23. Write property test for instant loading without accounts dependency
  - **Property 6: Carregamento instantâneo sem dependência de contas**
  - **Validates: Requirements 5.1, 5.4**

- [ ]* 24. Write property test for zero Supabase calls with complete data
  - **Property 7: Zero chamadas ao Supabase com dados completos**
  - **Validates: Requirements 5.2, 5.3, 6.4**

- [ ] 25. Final Checkpoint - Verificar todas as otimizações
  - Ensure all tests pass, ask the user if questions arise.
