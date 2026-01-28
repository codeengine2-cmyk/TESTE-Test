# Plano de Implementação

- [x] 1. Criar Componentes Skeleton
  - Criar componentes skeleton reutilizáveis para estados de carregamento
  - Usar componente USkeleton do Nuxt UI
  - Corresponder dimensões dos componentes finais para prevenir layout shift
  - _Requisitos: 1.1, 1.2, 1.4, 5.2_

- [x] 1.1 Criar componente PortfolioSummarySkeleton
  - Criar `app/components/portfolio/PortfolioSummarySkeleton.vue`
  - Implementar skeleton com 6 placeholders de métricas
  - Corresponder layout do componente PortfolioSummary
  - _Requisitos: 1.1, 5.2_

- [x] 1.2 Criar componente PortfolioTableSkeleton
  - Criar `app/components/portfolio/PortfolioTableSkeleton.vue`
  - Implementar skeleton com controles, linhas de tabela e paginação
  - Corresponder layout do componente PortfolioTable
  - _Requisitos: 1.1, 5.2_

- [x] 1.3 Criar componente TransactionsSummarySkeleton
  - Criar `app/components/transactions/TransactionsSummarySkeleton.vue`
  - Implementar skeleton com 2 secções (Compras/Vendas)
  - Corresponder layout do componente TransactionsSummary
  - _Requisitos: 1.2, 5.2_

- [x] 1.4 Criar componente TransactionsTableSkeleton
  - Criar `app/components/transactions/TransactionsTableSkeleton.vue`
  - Implementar skeleton com cabeçalho, linhas de tabela e paginação
  - Corresponder layout do componente TransactionsTable
  - _Requisitos: 1.2, 5.2_

- [x] 2. Atualizar Composable useOnboarding
  - Adicionar estado `checked` para rastrear se verificação foi concluída
  - Atualizar `needsOnboarding` para retornar true apenas após verificação
  - Atualizar `emptyStateType` para retornar null se não verificado
  - Adicionar tratamento de erros com try/catch
  - _Requisitos: 2.1, 2.2, 2.3, 2.4, 3.1, 3.3, 4.2_

- [x] 2.1 Adicionar estado checked ao useOnboarding
  - Adicionar ref `checked` inicializado como `false`
  - Definir `checked` como `true` após verificação concluir
  - Definir `checked` como `true` se user for null
  - Exportar `checked` no objeto de retorno
  - _Requisitos: 2.1_

- [x] 2.2 Atualizar computed needsOnboarding
  - Alterar lógica para: `checked.value && (!hasAccounts.value || !hasTransactions.value)`
  - Garantir que retorna true apenas após verificação
  - _Requisitos: 2.1, 2.2, 2.3, 2.4_

- [x] 2.3 Atualizar computed emptyStateType
  - Retornar `null` se `!checked.value`
  - Manter lógica existente para determinar tipo quando verificado
  - _Requisitos: 2.1, 2.2, 2.3_

- [x] 2.4 Melhorar tratamento de erros
  - Envolver busca de dados em try/catch
  - Registar erros no console
  - Definir estados apropriadamente em caso de erro
  - _Requisitos: 4.2_

- [x] 2.5 Escrever teste de propriedade para estado de carregamento
  - **Propriedade 1: Estado de carregamento mostra skeletons ao invés de EmptyState**
  - **Valida: Requisitos 2.1**
  - Gerar estados aleatórios de loading/checked
  - Verificar que skeletons renderizam quando loading=true ou checked=false
  - Verificar que EmptyState não renderiza nesses casos

- [x] 2.6 Escrever teste de propriedade para utilizador autenticado
  - **Propriedade 2: Utilizador autenticado dispara carregamento de dados**
  - **Valida: Requisitos 3.1**
  - Gerar transições de estado de utilizador
  - Verificar que checkOnboardingStatus é chamado quando utilizador é autenticado

- [x] 2.7 Escrever teste de propriedade para busca paralela
  - **Propriedade 3: Busca paralela de dados**
  - **Valida: Requisitos 3.3**
  - Verificar que fetchAccounts e getAllTransactionsDetail são chamados simultaneamente
  - Verificar que Promise.all é usado

- [x] 3. Atualizar Página Portfolio
  - Integrar componentes skeleton
  - Atualizar lógica de renderização condicional
  - Mostrar skeletons durante carregamento
  - Mostrar EmptyState apenas após verificação concluir
  - Mostrar dados quando disponíveis
  - _Requisitos: 1.1, 1.3, 2.1, 2.2, 2.4_

- [x] 3.1 Importar componentes skeleton
  - Importar PortfolioSummarySkeleton
  - Importar PortfolioTableSkeleton
  - _Requisitos: 1.1_

- [x] 3.2 Atualizar template com renderização condicional
  - Adicionar template de estado de carregamento com skeletons
  - Atualizar condição de EmptyState para verificar `checked`
  - Manter template de exibição de dados existente
  - _Requisitos: 1.1, 2.1, 2.4_

- [x] 3.3 Desestruturar checked do useOnboarding
  - Adicionar `checked` aos valores desestruturados
  - Usar nas condições do template
  - _Requisitos: 2.1_

- [x] 3.4 Escrever testes unitários para página portfolio
  - Testar renderização de skeleton durante carregamento
  - Testar renderização de EmptyState após verificação sem dados
  - Testar renderização de dados após verificação com dados

- [x] 4. Atualizar Página Transações
  - Integrar componentes skeleton
  - Atualizar lógica de renderização condicional
  - Mostrar skeletons durante carregamento
  - Mostrar EmptyState apenas após verificação concluir
  - Mostrar dados quando disponíveis
  - _Requisitos: 1.2, 1.3, 2.1, 2.3, 2.4_

- [x] 4.1 Importar componentes skeleton
  - Importar TransactionsSummarySkeleton
  - Importar TransactionsTableSkeleton
  - _Requisitos: 1.2_

- [x] 4.2 Atualizar template com renderização condicional
  - Adicionar template de estado de carregamento com skeletons
  - Atualizar condição de EmptyState para verificar `checked`
  - Manter template de exibição de dados existente
  - _Requisitos: 1.2, 2.1, 2.4_

- [x] 4.3 Desestruturar checked do useOnboarding
  - Adicionar `checked` aos valores desestruturados
  - Usar nas condições do template
  - _Requisitos: 2.1_

- [x] 4.4 Escrever testes unitários para página transações
  - Testar renderização de skeleton durante carregamento
  - Testar renderização de EmptyState após verificação sem dados
  - Testar renderização de dados após verificação com dados

- [x] 4.5 Escrever teste de propriedade para desabilitar interações
  - **Propriedade 4: Estado de carregamento desabilita interações**
  - **Valida: Requisitos 4.4**
  - Gerar estados de carregamento
  - Verificar que elementos interativos estão desabilitados quando loading=true

- [ ] 5. Criar Componente de Estado de Erro (Melhoria Opcional)
  - Criar componente de erro reutilizável
  - Adicionar funcionalidade de retry
  - Integrar nas páginas se necessário
  - _Requisitos: 4.2_

- [ ] 5.1 Criar componente ErrorState
  - Criar `app/components/common/ErrorState.vue`
  - Aceitar mensagem de erro e callback de retry como props
  - Exibir ícone de erro, mensagem e botão de retry
  - _Requisitos: 4.2_

- [ ] 5.2 Integrar ErrorState nas páginas
  - Adicionar estado de erro à página portfolio
  - Adicionar estado de erro à página transações
  - Tratar ação de retry
  - _Requisitos: 4.2_

- [x] 6. Testes Finais e Refinamento
  - Testar fluxos completos de utilizador
  - Verificar que não ocorre layout shift
  - Verificar métricas de performance
  - Ajustar dimensões de skeleton se necessário
  - _Requisitos: 1.3, 1.4, 3.4_

- [x] 6.1 Testar fluxo da página portfolio
  - Carregar página e verificar que skeletons aparecem
  - Aguardar dados e verificar transição suave
  - Testar cenários de estado vazio
  - Testar cenários de erro
  - _Requisitos: 1.1, 1.3, 2.1, 2.2, 4.2_

- [x] 6.2 Testar fluxo da página transações
  - Carregar página e verificar que skeletons aparecem
  - Aguardar dados e verificar transição suave
  - Testar cenários de estado vazio
  - Testar cenários de erro
  - _Requisitos: 1.2, 1.3, 2.1, 2.3, 4.2_

- [x] 6.3 Verificar performance e UX
  - Verificar que não ocorre layout shift
  - Verificar que carregamento é rápido com busca paralela
  - Garantir transições suaves
  - Testar em diferentes velocidades de rede
  - _Requisitos: 1.3, 1.4, 3.3, 3.4_

- [ ]* 6.4 Escrever testes de integração
  - Testar fluxo completo de carregamento até exibição de dados
  - Testar fluxos de recuperação de erro
  - Testar fluxos de estado vazio
