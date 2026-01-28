# Requirements: Migração de Cálculos de Comissões para o Servidor

## Objetivo
Migrar as funções de cálculo de comissões, juros corridos e taxas de câmbio do cliente (composables) para o servidor Nuxt (API routes), melhorando a segurança e centralizando a lógica de negócio.

## Contexto
Atualmente, os cálculos de comissões e juros corridos são executados no cliente através de composables Vue. Esta abordagem expõe a lógica de negócio e as taxas de comissão no frontend. A migração para o servidor:
- Protege a lógica de negócio sensível
- Centraliza os cálculos em um único local
- Permite validação server-side
- Melhora a manutenibilidade

## Requisitos Funcionais

### REQ-1: API de Cálculo de Comissões
- **REQ-1.1**: Criar endpoint `POST /api/calculations/commissions` que receba os parâmetros da transação e retorne as comissões calculadas
- **REQ-1.2**: O endpoint deve calcular comissões da corretora, CEVAMA e BODIVA
- **REQ-1.3**: Aplicar limites mínimos e máximos conforme preçário
- **REQ-1.4**: Calcular IVA (14%) sobre o total de comissões
- **REQ-1.5**: Retornar total da operação (valor + comissões para compra, valor - comissões para venda)

### REQ-2: API de Cálculo de Juros Corridos
- **REQ-2.1**: Criar endpoint `POST /api/calculations/accrued-interest` para cálculo de juros corridos
- **REQ-2.2**: Calcular datas de cupão (anterior e próximo)
- **REQ-2.3**: Calcular juros corridos brutos baseado na fórmula: `((taxa_cupao * valor_nominal / frequencia) / dias_entre_cupoes) * dias_desde_ultimo_cupao * quantidade`
- **REQ-2.4**: Calcular IAC (5% se maturidade >= 3 anos, 10% se < 3 anos)
- **REQ-2.5**: Calcular juros corridos líquidos (brutos - IAC)

### REQ-3: API de Taxa de Câmbio
- **REQ-3.1**: Criar endpoint `GET /api/exchange-rate` para buscar taxa de câmbio
- **REQ-3.2**: Aceitar parâmetros: `moedaId` e `date`
- **REQ-3.3**: Retornar a taxa de conversão mais recente até a data especificada

### REQ-4: API de Preçário
- **REQ-4.1**: Criar endpoint `GET /api/broker-pricing` para buscar preçário
- **REQ-4.2**: Aceitar parâmetros: `correctora_id`, `tipo_transacao`, `tipo_ativo_nome`, `mercado`
- **REQ-4.3**: Retornar taxas e limites de comissão

### REQ-5: API de Cálculos de Portfólio
- **REQ-5.1**: Criar endpoint `POST /api/calculations/portfolio` para cálculos em tempo real
- **REQ-5.2**: Calcular valores de mercado atualizados com juros corridos
- **REQ-5.3**: Calcular comissões de venda potenciais
- **REQ-5.4**: Calcular mais/menos valias brutas e líquidas

### REQ-6: Refatoração dos Composables
- **REQ-6.1**: Atualizar `useTransactionFormCommissions.ts` para chamar a API em vez de calcular localmente
- **REQ-6.2**: Atualizar `useTransactionFormAccruedInterest.ts` para chamar a API
- **REQ-6.3**: Atualizar `useExchangeRate.ts` para chamar a API
- **REQ-6.4**: Atualizar `usePortfolioCalculations.ts` para chamar a API
- **REQ-6.5**: Manter a interface dos composables inalterada para não quebrar os componentes

## Requisitos Não-Funcionais

### REQ-NF-1: Segurança
- Todos os endpoints devem verificar autenticação do usuário
- Usar `serverSupabaseClient` para acesso ao banco de dados

### REQ-NF-2: Performance
- Implementar cache para taxas de câmbio (válido por 1 hora)
- Implementar cache para preçário (válido por 24 horas)

### REQ-NF-3: Tipagem
- Criar tipos TypeScript para requests e responses das APIs
- Manter compatibilidade com tipos existentes

## Arquivos Afetados

### Composables a Migrar (lógica para servidor)
1. `app/composables/transactions/useCouponCalculations.ts` - Cálculos de cupões
2. `app/composables/transactions/useBrokerPricing.ts` - Busca e cálculo de preçário
3. `app/composables/transactions/useExchangeRate.ts` - Taxa de câmbio
4. `app/composables/portfolio/usePortfolioCalculations.ts` - Cálculos de portfólio

### Composables a Refatorar (chamar APIs)
1. `app/composables/transactions/useTransactionFormCommissions.ts`
2. `app/composables/transactions/useTransactionFormAccruedInterest.ts`
3. `app/composables/portfolio/usePortfolioSummary.ts`

### Componentes Consumidores (não devem precisar de alterações)
1. `app/components/transactions/TransactionForm.vue`
2. `app/components/portfolio/RealTimePortfolioTable.vue`

## Critérios de Aceitação
- [ ] Todos os endpoints retornam os mesmos valores que os composables atuais
- [ ] Componentes continuam funcionando sem alterações
- [ ] Testes manuais confirmam cálculos corretos
- [ ] Lógica de negócio não está mais exposta no cliente
