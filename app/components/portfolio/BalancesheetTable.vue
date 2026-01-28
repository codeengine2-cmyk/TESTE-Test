<script setup lang="ts">
import { usePortfolioSummary } from '~/composables/portfolio/usePortfolioSummary'
import { usePortfolioActions } from '~/composables/portfolio/usePortfolioActions'

const props = defineProps<{
  refreshKey?: number
}>()

const { formatCurrency, formatPercent } = useFormatters()
const { summary } = usePortfolioSummary()
const { fetchFinancialPositions } = usePortfolioActions()

// Estado local
const financialPositions = ref<{ classe: string, descricao: string, valor: number }[]>([])
const loading = ref(false)

const loadData = async () => {
  loading.value = true
  financialPositions.value = await fetchFinancialPositions()
  loading.value = false
}

onMounted(loadData)

watch(() => props.refreshKey, () => {
  loadData()
})

// Cálculos
const carteiraInvestimento = computed(() => summary.value?.valor_mercado_liquido || 0)

const outrosAtivos = computed(() => {
  return financialPositions.value.filter(p => p.classe === 'ativo')
})

const passivos = computed(() => {
  return financialPositions.value.filter(p => p.classe === 'passivo')
})

const totalOutrosAtivos = computed(() => outrosAtivos.value.reduce((acc, curr) => acc + (Number(curr.valor) || 0), 0))
const totalPassivos = computed(() => passivos.value.reduce((acc, curr) => acc + (Number(curr.valor) || 0), 0))

const patrimonioLiquido = computed(() => {
  return carteiraInvestimento.value + totalOutrosAtivos.value - totalPassivos.value
})

const _plPassivosRatio = computed(() => {
  if (totalPassivos.value === 0) return 0
  return patrimonioLiquido.value / totalPassivos.value
})

// Definição da tabela
type RowType = 'header' | 'subheader' | 'item' | 'total' | 'ratio'

interface TableRow {
  id: string
  label: string
  value?: number | string
  type: RowType
  class?: string
}

const columns = [
  {
    accessorKey: 'label',
    header: 'Descrição',
    class: 'w-2/3'
  },
  {
    accessorKey: 'value',
    header: 'Valor',
    class: 'w-1/3 text-right'
  }
]

const tableRows = computed<TableRow[]>(() => {
  const rows: TableRow[] = []

  // ... (rest of the computed logic remains the same, I will just copy the start of the columns definition and the end of the script to cover the columns change, then the template) ...
  // actually, replace_file_content needs exact logic. I'll just target the columns definition and then separate call for template.
  // Wait, I can do it in one go if I target the script end and template.

  // Let's do columns first.
  return rows
})
</script>

<template>
  <div class="w-full">
    <div class="font-bold text-center py-2 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 mb-2">
      Balanço Patrimonial
    </div>

    <UTable
      :data="tableRows"
      :columns="columns"
      :loading="loading"
    >
      <!-- Custom render for Label Column -->
      <template #label-cell="{ row }">
        <div
          :class="[
            (row.original as any).type === 'header' ? 'font-semibold text-gray-900 dark:text-gray-100' : '',
            (row.original as any).type === 'subheader' ? 'text-xs font-semibold text-gray-500 uppercase tracking-wide pl-4' : '',
            (row.original as any).type === 'item' ? 'pl-8' : '',
            (row.original as any).type === 'total' ? 'pl-4 font-medium' : '',
            (row.original as any).type === 'ratio' ? 'pl-4' : '',
            (row.original as any).class // Apply any custom classes passed in row
          ]"
        >
          {{ (row.original as any).label }}
        </div>
      </template>

      <!-- Custom render for Value Column -->
      <template #value-cell="{ row }">
        <div
          v-if="(row.original as any).value !== undefined"
          class="text-right"
          :class="[
            (row.original as any).type === 'total' ? 'font-bold text-primary-600 dark:text-primary-400' : ''
          ]"
        >
          <span v-if="(row.original as any).type === 'ratio'">{{ formatPercent(Number((row.original as any).value)) }}</span>
          <span v-else>{{ formatCurrency(Number((row.original as any).value)) }}</span>
        </div>
      </template>

      <template #empty>
        <div class="flex flex-col items-center justify-center py-12">
          <div
            v-if="loading"
            class="flex flex-col items-center"
          >
            <UIcon
              name="i-lucide-loader-circle"
              class="w-8 h-8 text-neutral-400 mb-3 animate-spin"
            />
            <span
              class="text-sm text-muted"
            >
              A carregar balanço...
            </span>
          </div>
          <div
            v-else
            class="flex flex-col items-center"
          >
            <UIcon
              name="i-lucide-inbox"
              class="w-8 h-8 text-neutral-400 mb-3"
            />
            <span class="text-sm text-muted">Nenhum dado de balanço encontrado</span>
          </div>
        </div>
      </template>
    </UTable>
  </div>
</template>
