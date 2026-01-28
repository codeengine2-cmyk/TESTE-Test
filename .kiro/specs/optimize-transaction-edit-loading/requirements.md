# Requirements Document

## Introduction

Este documento especifica os requisitos para otimização do carregamento do formulário de edição de transações. Atualmente, quando o utilizador clica em "Editar" numa transação na tabela, o formulário demora significativamente a carregar os dados devido a chamadas desnecessárias às APIs de cálculo.

### Fase 1 - Gargalos Identificados (Resolvidos)

1. **Watchers em cascata**: Quando o ativo é carregado, dispara watchers que chamam APIs de juros corridos e comissões, mesmo que esses valores já existam na transação
2. **Recálculos automáticos desnecessários**: Os composables de comissões e juros corridos recalculam automaticamente quando os valores são definidos, mesmo durante o carregamento inicial
3. **Chamadas sequenciais**: O loader faz chamadas sequenciais ao Supabase em vez de paralelas
4. **Múltiplos `nextTick()` desnecessários**: O loader usa vários `await nextTick()` que adicionam latência

### Fase 2 - Gargalos Adicionais Identificados (Parcialmente Resolvidos)

5. **Watch de moeda/taxa de câmbio**: Quando `asset` muda, o watch `[asset, settlementDate]` dispara `getAssetCurrency()` que faz uma chamada adicional ao Supabase, mesmo que os dados de moeda já estejam disponíveis na transação ✅ RESOLVIDO
6. **Dependência de loadAccounts**: O watch de carregamento espera por `custodyAccountsData.length > 0` antes de carregar a transação, criando uma dependência sequencial desnecessária
7. **Chamadas duplicadas ao Supabase**: O loader busca o ativo via `v_ti_ativos_resumo`, mas o watch de moeda também busca informações do mesmo ativo ✅ RESOLVIDO
8. **Dados de moeda não incluídos no loader**: O loader não preenche `assetCurrencyCode` diretamente, forçando o watch a fazer uma chamada extra ✅ RESOLVIDO

### Fase 3 - Gargalos Críticos Identificados (Pendentes)

9. **Dependência sequencial de loadAccounts()**: O watch que carrega a transação espera por `custodyAccountsData.length > 0`, mas `loadAccounts()` só é chamado no `onMounted`. Isto cria uma espera de ~500-800ms antes do carregamento da transação começar.

10. **fetchAccounts() faz 2 chamadas sequenciais ao Supabase**:
    - Primeiro busca `ti_conta_custodia_acessos` para obter IDs de acesso
    - Depois busca `ti_conta_custodia` com os IDs
    - Cada chamada adiciona ~200-300ms de latência

11. **Busca desnecessária de conta de custódia no loader**: O loader busca o ID da conta de custódia via `ti_conta_custodia` usando o número da conta (`conta_custodia`), quando a transação já poderia incluir o `conta_custodia_id` diretamente.

12. **Busca desnecessária de ativo no loader**: O loader busca dados do ativo via `v_ti_ativos_resumo`, mas a transação já poderia incluir todos os dados necessários do ativo (código, tipo, valor nominal, taxa cupão, etc.) através de um JOIN na view de transações.

A solução foca em **carregar rapidamente** usando os valores já armazenados na transação e suprimindo recálculos automáticos durante o carregamento.

## Glossary

- **TransactionForm**: Componente Vue responsável pelo formulário de criação/edição de transações
- **TransactionFormLoader**: Composable que carrega dados de uma transação existente para edição
- **Watchers em cascata**: Watchers Vue que disparam outros watchers quando os valores mudam
- **Flag de supressão**: Variável booleana que indica ao sistema para ignorar recálculos automáticos

## Requirements

### Requirement 1

**User Story:** Como utilizador, quero que o formulário de edição carregue rapidamente os dados da transação, para que eu possa editar sem esperar por recálculos desnecessários.

#### Acceptance Criteria

1. WHEN o utilizador clica em "Editar" numa transação THEN o Sistema SHALL preencher os campos do formulário com os valores armazenados na transação em menos de 500ms
2. WHEN o formulário está a carregar dados para edição THEN o Sistema SHALL suprimir chamadas às APIs de cálculo de juros corridos e comissões
3. WHEN os dados são carregados THEN o Sistema SHALL usar os valores de juros corridos e comissões já armazenados na transação
4. WHEN o carregamento completa THEN o Sistema SHALL reativar os watchers para permitir recálculos quando o utilizador alterar campos

### Requirement 2

**User Story:** Como utilizador, quero que os valores calculados sejam recalculados apenas quando eu alterar campos relevantes, para que o sistema seja responsivo.

#### Acceptance Criteria

1. WHEN uma transação com juros corridos é carregada para edição THEN o Sistema SHALL exibir os valores de juros corridos armazenados sem chamar a API
2. WHEN uma transação com comissões é carregada para edição THEN o Sistema SHALL exibir os valores de comissões armazenados sem chamar a API
3. WHEN o utilizador altera um campo que afeta cálculos (quantidade, preço, ativo, data) após o carregamento THEN o Sistema SHALL recalcular os valores via API
4. IF os valores armazenados não existirem na transação THEN o Sistema SHALL calcular os valores via API

### Requirement 3

**User Story:** Como desenvolvedor, quero que o código de carregamento seja otimizado e fácil de manter.

#### Acceptance Criteria

1. WHEN o loader é executado THEN o Sistema SHALL usar Promise.all para buscar conta de custódia e ativo em paralelo
2. WHEN os dados são carregados THEN o Sistema SHALL usar um flag de supressão para evitar que watchers disparem durante o carregamento
3. WHEN o formulário carrega valores de comissões THEN o Sistema SHALL preencher os campos diretamente dos valores da transação
4. WHEN o loader completa THEN o Sistema SHALL definir o flag de supressão como false para reativar watchers

### Requirement 4

**User Story:** Como utilizador, quero que o carregamento de edição não faça chamadas desnecessárias ao servidor para dados que já estão disponíveis.

#### Acceptance Criteria

1. WHEN uma transação é carregada para edição THEN o Sistema SHALL usar os dados de moeda já incluídos na resposta do ativo em vez de fazer uma chamada separada
2. WHEN o watch de moeda/taxa de câmbio detecta que está em modo de carregamento de edição THEN o Sistema SHALL ignorar a execução e usar os dados já carregados
3. WHEN o loader carrega o ativo THEN o Sistema SHALL incluir e preencher o código da moeda diretamente no estado do formulário
4. WHEN o loader completa THEN o Sistema SHALL ter preenchido todos os campos sem chamadas adicionais ao Supabase além das necessárias para conta e ativo

### Requirement 5

**User Story:** Como utilizador, quero que o formulário de edição carregue instantaneamente sem esperar pelo carregamento de contas de custódia.

#### Acceptance Criteria

1. WHEN o utilizador clica em "Editar" numa transação THEN o Sistema SHALL iniciar o carregamento dos dados da transação imediatamente, sem esperar pelo carregamento de contas de custódia
2. WHEN a transação é carregada para edição THEN o Sistema SHALL usar o ID da conta de custódia já incluído na transação em vez de buscar no Supabase
3. WHEN a transação é carregada para edição THEN o Sistema SHALL usar os dados do ativo já incluídos na transação em vez de buscar no Supabase
4. WHEN o formulário de edição é aberto THEN o Sistema SHALL preencher todos os campos em menos de 100ms usando apenas dados já disponíveis na transação

### Requirement 6

**User Story:** Como desenvolvedor, quero que a view de transações inclua todos os dados necessários para edição, eliminando chamadas adicionais ao Supabase.

#### Acceptance Criteria

1. WHEN a view de transações é consultada THEN o Sistema SHALL incluir o ID da conta de custódia (`conta_custodia_id`) além do número da conta
2. WHEN a view de transações é consultada THEN o Sistema SHALL incluir os dados completos do ativo (código, tipo, valor nominal, taxa cupão, periodicidade, data maturidade, moeda)
3. WHEN a view de transações é consultada THEN o Sistema SHALL incluir o ID do cliente associado à conta de custódia (se existir)
4. WHEN o loader recebe uma transação com dados completos THEN o Sistema SHALL preencher o formulário sem fazer nenhuma chamada ao Supabase

### Requirement 7

**User Story:** Como utilizador, quero que o dropdown de conta de custódia mostre o nome correto da conta durante a edição, mesmo antes das contas serem carregadas.

#### Acceptance Criteria

1. WHEN o formulário de edição carrega antes das contas serem carregadas THEN o Sistema SHALL exibir o número/nome da conta de custódia da transação no dropdown
2. WHEN as contas são carregadas posteriormente THEN o Sistema SHALL manter a seleção correta da conta de custódia
3. WHEN o utilizador abre o dropdown THEN o Sistema SHALL mostrar todas as contas disponíveis com a conta atual selecionada

### Requirement 8

**User Story:** Como utilizador, quero que os valores de juros corridos e comissões sejam exibidos imediatamente sem "piscar" ou mostrar valores incorretos temporariamente.

#### Acceptance Criteria

1. WHEN o formulário de edição carrega THEN o Sistema SHALL exibir os valores de juros corridos armazenados imediatamente sem mostrar valores vazios ou zeros temporários
2. WHEN o formulário de edição carrega THEN o Sistema SHALL exibir os valores de comissões armazenados imediatamente sem mostrar valores vazios ou zeros temporários
3. WHEN o flag isLoadingEdit é desativado THEN o Sistema SHALL garantir que todos os valores já estão preenchidos antes de permitir recálculos
