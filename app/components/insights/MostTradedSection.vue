<script setup lang="ts">
import MarketDataTable from '~/components/insights/MarketDataTable.vue'
import PeriodSelector from '~/components/common/PeriodSelector.vue'
import { useCategoryFilters } from '~/composables/insights/useCategoryFilters'

type PeriodType = 'today' | '7d' | 'mtd' | '1m' | '3m' | '6m' | 'ytd' | '1y' | 'custom'

// Usar filtros de categoria
const { allowedTipologias } = useCategoryFilters()

// Estado para seleção de período
const selectedPeriod = ref<PeriodType>('today')
const customDateRange = ref<{
  start: string | null
  end: string | null
}>({
  start: null,
  end: null
})

// Datas ativas para passar à tabela
const activeDates = ref<{
  start: string | undefined
  end: string | undefined
}>({
  start: undefined,
  end: undefined
})

// Referência para o componente da tabela
const tableRef = ref()

// Função para calcular datas baseado no período
const calculateDateRange = (period: PeriodType): { start: string, end: string } | null => {
  const today = new Date()
  const end = today.toISOString().split('T')[0]!
  let start: Date

  switch (period) {
    case 'today':
      // Para hoje, retornar null para usar dados atuais (não históricos)
      return null

    case '7d':
      start = new Date(today)
      start.setDate(today.getDate() - 7)
      return { start: start.toISOString().split('T')[0]!, end }

    case 'mtd': // Month to date
      start = new Date(today.getFullYear(), today.getMonth(), 1)
      return { start: start.toISOString().split('T')[0]!, end }

    case '1m':
      start = new Date(today)
      start.setMonth(today.getMonth() - 1)
      return { start: start.toISOString().split('T')[0]!, end }

    case '3m':
      start = new Date(today)
      start.setMonth(today.getMonth() - 3)
      return { start: start.toISOString().split('T')[0]!, end }

    case '6m':
      start = new Date(today)
      start.setMonth(today.getMonth() - 6)
      return { start: start.toISOString().split('T')[0]!, end }

    case 'ytd': // Year to date
      start = new Date(today.getFullYear(), 0, 1)
      return { start: start.toISOString().split('T')[0]!, end }

    case '1y':
      start = new Date(today)
      start.setFullYear(today.getFullYear() - 1)
      return { start: start.toISOString().split('T')[0]!, end }

    default:
      return null
  }
}

// Função para carregar dados baseado no período
const loadDataForPeriod = async (period: PeriodType) => {
  if (period === 'custom') {
    // Não fazer nada, esperar o usuário aplicar as datas customizadas
    return
  }

  const dateRange = calculateDateRange(period)

  if (dateRange) {
    // Atualizar datas ativas
    activeDates.value = {
      start: dateRange.start,
      end: dateRange.end
    }
  } else {
    // Limpar datas para carregar dados atuais
    activeDates.value = {
      start: undefined,
      end: undefined
    }
  }
}

// Handler para mudança de período
const handlePeriodChange = async (period: PeriodType) => {
  selectedPeriod.value = period

  if (period !== 'custom') {
    await loadDataForPeriod(period)
  }
}

// Handler para aplicar período customizado
const handleApplyCustom = async () => {
  if (!customDateRange.value.start || !customDateRange.value.end) {
    return
  }

  // Atualizar datas ativas
  activeDates.value = {
    start: customDateRange.value.start,
    end: customDateRange.value.end
  }
}

// Observar mudanças na categoria para atualizar dados
watch(() => allowedTipologias.value, async () => {
  // Recarregar período atual quando categoria muda
  await loadDataForPeriod(selectedPeriod.value)
}, { deep: true })
</script>

<template>
  <div class="space-y-6">
    <!-- Seletor de Período -->
    <PeriodSelector
      v-model="selectedPeriod"
      v-model:start-date="customDateRange.start"
      v-model:end-date="customDateRange.end"
      @update:model-value="handlePeriodChange"
      @apply-custom="handleApplyCustom"
    />

    <!-- Tabela -->
    <MarketDataTable
      ref="tableRef"
      data-type="most-traded"
      export-title="Mais Negociados"
      sheet-name="Mais Negociados"
      :limit="50"
      :tipologias="allowedTipologias"
      :start-date="activeDates.start"
      :end-date="activeDates.end"
    />
  </div>
</template>
