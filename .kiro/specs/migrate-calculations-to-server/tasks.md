# Tarefas: Migração de Cálculos de Comissões para o Servidor

## Criar estrutura de pastas do servidor
- [x] 1.1: Criar pasta `server/api/calculations/`
- [x] 1.2: Criar pasta `server/utils/`

## Criar tipos TypeScript para APIs
- [x] 2.1: Criar arquivo `app/types/api/CalculationsApi.ts`
- [x] 2.2: Definir interfaces para requests e responses de todas as APIs

## Criar server/utils/couponCalculations.ts
- [x] 3.1: Migrar `getFrequencyFromPeriodicity()` de `useCouponCalculations.ts`
- [x] 3.2: Migrar `calculatePreviousCouponDate()` 
- [x] 3.3: Migrar `calculateNextCouponDate()`
- [x] 3.4: Migrar `calculateCouponDates()`
- [x] 3.5: Migrar `getDaysDifference()`
- [x] 3.6: Migrar `shouldCalculateAccruedInterest()`
- [x] 3.7: Migrar `calculateAccruedInterest()`
- [x] 3.8: Migrar `calculateIAC()`
- [x] 3.9: Migrar `calculateNetAccruedInterest()`

## Criar server/utils/commissionCalculations.ts
- [x] 4.1: Criar função `calculateCommission(base, min, max, value)`
- [x] 4.2: Migrar lógica de `calculateCommissions()` de `useBrokerPricing.ts`
- [x] 4.3: Criar função `calculateIVA(totalCommissions)`
- [x] 4.4: Criar função `calculateOperationTotal(transactionValue, totalWithIva, type)`

## Criar server/api/exchange-rate.get.ts
- [x] 5.1: Implementar handler com autenticação via `serverSupabaseClient`
- [x] 5.2: Aceitar query params: `moedaId`, `date`
- [x] 5.3: Buscar taxa de câmbio mais recente até a data
- [x] 5.4: Retornar `{ rate: number | null }`

## Criar server/api/broker-pricing.get.ts
- [x] 6.1: Implementar handler com autenticação
- [x] 6.2: Aceitar query params: `correctoraId`, `tipoTransacao`, `tipoAtivoNome`, `mercado`
- [x] 6.3: Buscar IDs de tipo_transacao e tipo_ativo pelo nome
- [x] 6.4: Buscar preçário completo com relações
- [x] 6.5: Retornar `{ pricing: BrokerPricingWithRelations | null }`

## Criar server/api/calculations/accrued-interest.post.ts
- [x] 7.1: Implementar handler com autenticação
- [x] 7.2: Validar body: `assetId`, `settlementDate`, `quantity`
- [x] 7.3: Buscar dados do ativo (taxa_cupao, valor_nominal, periodicidade, data_maturidade, maturidade_em_anos, tipo_nome)
- [x] 7.4: Verificar se tipo de ativo requer cálculo de juros
- [x] 7.5: Calcular datas de cupão usando `couponCalculations`
- [x] 7.6: Calcular juros corridos brutos, IAC e líquidos
- [x] 7.7: Retornar `AccruedInterestResponse`

## Criar server/api/calculations/commissions.post.ts
- [x] 8.1: Implementar handler com autenticação
- [x] 8.2: Validar body: `custodyAccountId`, `transactionType`, `assetId`, `assetTypeNome`, `market`, `quantity`, `price`, `netAccruedInterest?`, `settlementDate`
- [x] 8.3: Buscar conta de custódia para obter `correctora_id`
- [x] 8.4: Buscar preçário da corretora
- [x] 8.5: Buscar moeda do ativo e taxa de câmbio se necessário
- [x] 8.6: Ajustar limites min/max do preçário pela taxa de câmbio
- [x] 8.7: Calcular valor da transação (considerando renda fixa vs ações)
- [x] 8.8: Calcular comissões usando `commissionCalculations`
- [x] 8.9: Calcular IVA e total com IVA
- [x] 8.10: Calcular total da operação (compra: + comissões, venda: - comissões)
- [x] 8.11: Retornar `CommissionsResponse`

## Criar server/api/calculations/portfolio.post.ts
- [x] 9.1: Implementar handler com autenticação
- [x] 9.2: Validar body: `items`, `secondsElapsed`, `exchangeRates`
- [x] 9.3: Para cada item, calcular valores em tempo real:
  - Juros corridos brutos atualizados
  - Juros corridos líquidos atualizados
  - VM atual com incremento de juros
  - Comissões de venda (BODIVA, corretora, CEVAMA)
  - VM líquido
  - Mais/menos valias brutas e líquidas
- [x] 9.4: Retornar `PortfolioCalculationsResponse`

## Refatorar useExchangeRate.ts
- [x] 10.1: Manter interface pública inalterada
- [x] 10.2: Substituir chamadas diretas ao Supabase por `$fetch('/api/exchange-rate')`
- [x] 10.3: Manter `getAssetCurrency()` local (busca simples, não é cálculo)
- [x] 10.4: Manter `getCurrencyId()` local

## Refatorar useBrokerPricing.ts
- [x] 11.1: Manter interface pública inalterada
- [x] 11.2: Substituir `getPricingForTransaction()` por chamada à API
- [x] 11.3: Remover `calculateCommissions()` local (agora está no servidor)
- [x] 11.4: Manter `getPricing()` e `getPricingByBroker()` se ainda forem usados em outros lugares

## Refatorar useTransactionFormAccruedInterest.ts
- [x] 12.1: Manter interface pública inalterada
- [x] 12.2: Substituir cálculos locais por chamada a `$fetch('/api/calculations/accrued-interest')`
- [x] 12.3: Manter handlers de input manual (override dos cálculos)
- [x] 12.4: Adicionar debounce para evitar muitas chamadas à API

## Refatorar useTransactionFormCommissions.ts
- [x] 13.1: Manter interface pública inalterada
- [x] 13.2: Substituir cálculos locais por chamada a `$fetch('/api/calculations/commissions')`
- [x] 13.3: Manter handlers de input manual para override
- [x] 13.4: Adicionar debounce para evitar muitas chamadas à API
- [x] 13.5: Remover dependência de `useBrokerPricing` e `useExchangeRate` (agora feito no servidor)

## Avaliar usePortfolioCalculations.ts
- [x] 14.1: Analisar se faz sentido migrar para servidor (performance vs segurança)
- [x] 14.2: Se migrar: substituir por chamada à API
- [x] 14.3: Se manter local: documentar decisão (cálculos a cada segundo = muitas requisições)
- [x] 14.4: Alternativa: usar API apenas para cálculo inicial, manter incrementos locais

## Testar formulário de transações
- [x] 15.1: Testar criação de transação de compra com ativo de renda fixa
- [x] 15.2: Testar criação de transação de venda com ativo de renda fixa
- [x] 15.3: Testar transação com ativo em moeda estrangeira (USD)
- [x] 15.4: Testar transação com ações (sem juros corridos)
- [x] 15.5: Verificar que valores calculados são idênticos aos anteriores

## Testar tabela de portfólio
- [x] 16.1: Verificar que valores de mercado são calculados corretamente
- [x] 16.2: Verificar que comissões potenciais estão corretas
- [x] 16.3: Verificar que mais/menos valias estão corretas
- [x] 16.4: Testar atualização em tempo real

## Validação final
- [x] 17.1: Comparar valores calculados antes e depois da migração
- [x] 17.2: Verificar que não há erros no console
- [x] 17.3: Verificar performance (tempo de resposta das APIs)
- [x] 17.4: Documentar qualquer diferença encontrada

---

## Notas de Implementação

### Autenticação nos Endpoints
```typescript
// Padrão para todos os endpoints
export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const user = await serverSupabaseUser(event)
  
  if (!user) {
    throw createError({
      statusCode: 401,
      message: 'Não autorizado'
    })
  }
  
  // ... resto da implementação
})
```

### Debounce nos Composables
```typescript
// Usar useDebounceFn do VueUse ou implementar manualmente
import { useDebounceFn } from '@vueuse/core'

const debouncedFetch = useDebounceFn(async () => {
  const result = await $fetch('/api/calculations/commissions', {
    method: 'POST',
    body: { ... }
  })
  // processar resultado
}, 300)
```

### Tratamento de Erros
```typescript
// Nos composables, tratar erros da API graciosamente
try {
  const result = await $fetch('/api/calculations/commissions', { ... })
  // usar resultado
} catch (error) {
  console.error('Erro ao calcular comissões:', error)
  // fallback ou mostrar erro ao usuário
}
```
