# Design: Migração de Cálculos de Comissões para o Servidor

## Visão Geral da Arquitetura

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENTE (app/)                          │
├─────────────────────────────────────────────────────────────────┤
│  components/                    composables/                    │
│  ├── TransactionForm.vue        ├── useTransactionFormCommissions.ts │
│  └── RealTimePortfolioTable.vue ├── useTransactionFormAccruedInterest.ts │
│                                 ├── useExchangeRate.ts (refatorado) │
│                                 └── usePortfolioCalculations.ts │
│                                        │                        │
│                                        │ $fetch()               │
│                                        ▼                        │
└─────────────────────────────────────────────────────────────────┘
                                         │
                                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                        SERVIDOR (server/)                       │
├─────────────────────────────────────────────────────────────────┤
│  api/calculations/              utils/                          │
│  ├── commissions.post.ts        ├── couponCalculations.ts       │
│  ├── accrued-interest.post.ts   ├── commissionCalculations.ts   │
│  └── portfolio.post.ts          └── brokerPricing.ts            │
│                                                                 │
│  api/                                                           │
│  ├── exchange-rate.get.ts                                       │
│  └── broker-pricing.get.ts                                      │
└─────────────────────────────────────────────────────────────────┘
```

## Estrutura de Arquivos a Criar

```
server/
├── api/
│   ├── calculations/
│   │   ├── commissions.post.ts      # Cálculo completo de comissões
│   │   ├── accrued-interest.post.ts # Cálculo de juros corridos
│   │   └── portfolio.post.ts        # Cálculos de portfólio em tempo real
│   ├── exchange-rate.get.ts         # Busca taxa de câmbio
│   └── broker-pricing.get.ts        # Busca preçário da corretora
└── utils/
    ├── couponCalculations.ts        # Funções puras de cálculo de cupões
    ├── commissionCalculations.ts    # Funções puras de cálculo de comissões
    └── brokerPricing.ts             # Funções de busca de preçário
```

## Tipos a Criar

```typescript
// app/types/api/CalculationsApi.ts

// Request/Response para Comissões
interface CommissionsRequest {
  custodyAccountId: number
  transactionType: 'compra' | 'venda'
  assetId: number
  assetTypeNome: string
  market: 'primário' | 'secundário'
  quantity: number
  price: number
  netAccruedInterest?: number
  settlementDate: string // ISO date
}

interface CommissionsResponse {
  commissions: {
    correctora: number
    cevama: number
    bodiva: number
    total: number
  }
  commissionRates: {
    correctora: number
    cevama: number
    bodiva: number
  }
  iva: number
  totalWithIva: number
  operationTotal: number
  transactionValue: number
}

// Request/Response para Juros Corridos
interface AccruedInterestRequest {
  assetId: number
  settlementDate: string // ISO date
  quantity: number
}

interface AccruedInterestResponse {
  accruedInterest: number | null
  iac: number | null
  netAccruedInterest: number | null
  couponDates: {
    previousCoupon: string | null
    nextCoupon: string | null
  }
}

// Request/Response para Taxa de Câmbio
interface ExchangeRateRequest {
  moedaId: number
  date: string // ISO date
}

interface ExchangeRateResponse {
  rate: number | null
}

// Request/Response para Preçário
interface BrokerPricingRequest {
  correctoraId: number
  tipoTransacao: 'compra' | 'venda'
  tipoAtivoNome: string
  mercado: 'primário' | 'secundário'
}

interface BrokerPricingResponse {
  pricing: BrokerPricingWithRelations | null
}

// Request/Response para Cálculos de Portfólio
interface PortfolioCalculationsRequest {
  items: PortfolioItem[]
  secondsElapsed: number
  exchangeRates: Record<string, number>
}

interface PortfolioCalculationsResponse {
  items: PortfolioItem[]
}
```

## Tarefas de Implementação

### Fase 1: Infraestrutura do Servidor

- [ ] **Task 1.1**: Criar estrutura de pastas `server/api/calculations/` e `server/utils/`
- [ ] **Task 1.2**: Criar tipos TypeScript em `app/types/api/CalculationsApi.ts`

### Fase 2: Utilitários do Servidor (Funções Puras)

- [ ] **Task 2.1**: Criar `server/utils/couponCalculations.ts` - migrar funções de `useCouponCalculations.ts`
- [ ] **Task 2.2**: Criar `server/utils/commissionCalculations.ts` - migrar função `calculateCommissions` de `useBrokerPricing.ts`

### Fase 3: APIs do Servidor

- [ ] **Task 3.1**: Criar `server/api/exchange-rate.get.ts` - endpoint de taxa de câmbio
- [ ] **Task 3.2**: Criar `server/api/broker-pricing.get.ts` - endpoint de preçário
- [ ] **Task 3.3**: Criar `server/api/calculations/accrued-interest.post.ts` - endpoint de juros corridos
- [ ] **Task 3.4**: Criar `server/api/calculations/commissions.post.ts` - endpoint de comissões
- [ ] **Task 3.5**: Criar `server/api/calculations/portfolio.post.ts` - endpoint de cálculos de portfólio

### Fase 4: Refatoração dos Composables

- [ ] **Task 4.1**: Refatorar `useExchangeRate.ts` para usar API
- [ ] **Task 4.2**: Refatorar `useBrokerPricing.ts` para usar API (manter `calculateCommissions` local como fallback)
- [ ] **Task 4.3**: Refatorar `useTransactionFormAccruedInterest.ts` para usar API
- [ ] **Task 4.4**: Refatorar `useTransactionFormCommissions.ts` para usar API
- [ ] **Task 4.5**: Refatorar `usePortfolioCalculations.ts` para usar API (opcional - pode manter local para performance)

### Fase 5: Testes e Validação

- [ ] **Task 5.1**: Testar formulário de transações com novos endpoints
- [ ] **Task 5.2**: Testar tabela de portfólio com novos endpoints
- [ ] **Task 5.3**: Validar que os valores calculados são idênticos aos anteriores

## Detalhes de Implementação

### server/utils/couponCalculations.ts

```typescript
// Funções puras sem dependências de Vue ou Supabase
export function getFrequencyFromPeriodicity(periodicidade: string | null): number | null
export function calculatePreviousCouponDate(settlementDate: Date, maturityDate: Date, frequency: number): Date
export function calculateNextCouponDate(previousCouponDate: Date, frequency: number): Date
export function calculateCouponDates(settlementDate: Date, maturityDate: string, periodicidade: string): CouponDates
export function calculateAccruedInterest(params: AccruedInterestParams): number | null
export function calculateIAC(accruedInterestGross: number, maturidadeEmAnos: number): number | null
export function calculateNetAccruedInterest(gross: number, iac: number): number | null
```

### server/utils/commissionCalculations.ts

```typescript
// Funções puras de cálculo
export function calculateCommission(base: number, min: number, max: number, value: number): number
export function calculateCommissions(pricing: BrokerPricing, valorTransacao: number): Commissions
export function calculateIVA(totalCommissions: number): number
export function calculateOperationTotal(transactionValue: number, totalWithIva: number, type: 'compra' | 'venda'): number
```

### server/api/calculations/commissions.post.ts

```typescript
export default defineEventHandler(async (event) => {
  // 1. Verificar autenticação
  const client = await serverSupabaseClient(event)
  
  // 2. Validar body
  const body = await readBody<CommissionsRequest>(event)
  
  // 3. Buscar dados necessários (conta, preçário, moeda)
  // 4. Calcular comissões usando utils
  // 5. Retornar resultado
})
```

## Considerações de Performance

1. **Cache de Preçário**: O preçário raramente muda, pode ser cacheado por 24h
2. **Cache de Taxa de Câmbio**: Taxas do dia podem ser cacheadas por 1h
3. **Cálculos de Portfólio**: Para atualizações em tempo real (a cada segundo), manter cálculos no cliente pode ser mais eficiente. Considerar usar API apenas para cálculo inicial e manter incrementos no cliente.

## Rollback Plan

Se houver problemas:
1. Os composables originais serão mantidos como backup
2. Adicionar flag `USE_SERVER_CALCULATIONS` no `.env` para alternar entre cliente/servidor
3. Composables podem ter fallback para cálculo local se API falhar
