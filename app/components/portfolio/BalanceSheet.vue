<script setup lang="ts">
import { usePortfolioSummary } from '~/composables/portfolio/usePortfolioSummary'
import { usePortfolioActions } from '~/composables/portfolio/usePortfolioActions'
import { useNaniinvestIntegration } from '~/composables/portfolio/useNaniinvestIntegration'
import { useFinancialRunway } from '~/composables/portfolio/useFinancialRunway'
import { usePortfolioStore } from '~/stores/portfolio'
import { storeToRefs } from 'pinia'

const { formatCurrency, formatPercent } = useFormatters()
const { summary, loading: summaryLoading, ratesLoading } = usePortfolioSummary()
const { fetchFinancialPositions } = usePortfolioActions()
const { saldoAtual: naniinvestSaldo, integrationData: naniinvestData } = useNaniinvestIntegration()

const portfolioStore = usePortfolioStore()
const { selectedClientId } = storeToRefs(portfolioStore)

// Props e Emits
const props = defineProps<{
  refreshKey?: number
}>()

const emit = defineEmits(['add-item', 'edit-balance'])

// Estado para armazenar as posições financeiras
const financialPositions = ref<{ classe: string, valor: number }[]>([])
const loadingPositions = ref(false)

// Estado para controlar a expansão das secções
const isAssetsExpanded = ref(false)
const isLiabilitiesExpanded = ref(false)

const loadData = async () => {
  loadingPositions.value = true
  financialPositions.value = await fetchFinancialPositions(selectedClientId.value)
  loadingPositions.value = false
}

// Carregar dados ao montar
onMounted(() => {
  loadData()
})

// Watch para recarregar quando o pai solicitar
watch(() => props.refreshKey, () => {
  loadData()
})

// Watch para recarregar quando o cliente mudar
watch(selectedClientId, () => {
  loadData()
})

// Ações do Dropdown
const items = [
  [
    {
      label: 'Adicionar Item',
      icon: 'i-lucide-plus-circle',
      onSelect: () => {
        emit('add-item')
      }
    },
    {
      label: 'Editar Balanço',
      icon: 'i-lucide-pencil',
      onSelect: () => {
        emit('edit-balance')
      }
    }
  ]
]

// Cálculos
const carteiraInvestimento = computed(() => summary.value.valor_mercado_liquido || 0)

const outrosAtivos = computed(() => {
  return financialPositions.value
    .filter(p => p.classe === 'ativo')
    .reduce((acc, curr) => acc + (Number(curr.valor) || 0), 0)
})

// Total de ativos = Carteira de investimento + Outros Ativos
const totalAtivos = computed(() => carteiraInvestimento.value + outrosAtivos.value)

// Saldo Naniinvest (só exibido se > 0 e se não houver filtro de cliente)
const hasNaniinvestSaldo = computed(() => {
  if (selectedClientId.value !== null) return false
  return naniinvestData.value !== null && naniinvestSaldo.value > 0
})

const outrosPassivos = computed(() => {
  return financialPositions.value
    .filter(p => p.classe === 'passivo')
    .reduce((acc, curr) => acc + (Number(curr.valor) || 0), 0)
})

// Total de passivos = Naniinvest + Outros Passivos
const totalPassivos = computed(() => {
  return (hasNaniinvestSaldo.value ? naniinvestSaldo.value : 0) + outrosPassivos.value
})

const patrimonioLiquido = computed(() => {
  return totalAtivos.value - totalPassivos.value
})

const plPassivosRatio = computed(() => {
  if (totalPassivos.value === 0) return 0
  return patrimonioLiquido.value / totalPassivos.value * 100
})

// Financial Runway
const assetGrowth = computed(() => summary.value.crescimento_por_segundo || 0)
const liabilityGrowth = computed(() => naniinvestData.value?.lucro_por_segundo || 0)

const { formattedRunway, statusColor } = useFinancialRunway(
  patrimonioLiquido,
  assetGrowth,
  liabilityGrowth
)

// Verifica se há dados reais carregados
const hasRealData = computed(() => {
  return summary.value.valor_mercado_liquido !== 0
    || summary.value.valor_investido !== 0
    || financialPositions.value.length > 0
})

// Computed que combina todos os estados de loading
const isFullyLoaded = computed(() => {
  const notLoading = !loadingPositions.value && !summaryLoading.value && !ratesLoading.value
  return notLoading && hasRealData.value
})

// Funções para alternar expansão
const toggleAssets = () => {
  isAssetsExpanded.value = !isAssetsExpanded.value
}

const toggleLiabilities = () => {
  isLiabilitiesExpanded.value = !isLiabilitiesExpanded.value
}
</script>

<template>
  <UCard
    :ui="{
      root: 'w-full h-full bg-white dark:bg-neutral-900 ring-1 ring-neutral-200 dark:ring-neutral-800 divide-y divide-neutral-200 dark:divide-neutral-800 flex flex-col',
      header: 'px-3 py-2 sm:px-4 shrink-0',
      body: 'px-3 py-2 sm:px-4 flex-1'
    }"
  >
    <!-- Header -->
    <template #header>
      <div class="flex items-center justify-between w-full h-6">
        <h3 class="text-xs font-medium text-default">
          Balanço Patrimonial
        </h3>
        <UDropdownMenu
          :items="items"
          :content="{ align: 'end' }"
        >
          <UButton
            color="neutral"
            variant="ghost"
            icon="i-lucide-ellipsis"
          />
        </UDropdownMenu>
      </div>
    </template>

    <!-- Body Content -->
    <div class="space-y-2">
      <!-- ATIVOS (colapsável) -->
      <div>
        <button
          type="button"
          class="flex items-center justify-between w-full gap-4 group"
          @click="toggleAssets"
        >
          <span class="flex items-center gap-1 text-xs text-muted">
            <UIcon
              name="i-lucide-chevron-right"
              class="w-3 h-3 transition-transform duration-200"
              :class="{ 'rotate-90': isAssetsExpanded }"
            />
            Ativos:
          </span>
          <span class="text-xs font-medium text-default">{{ formatCurrency(totalAtivos) }}</span>
        </button>

        <!-- Detalhes dos Ativos -->
        <Transition name="collapse">
          <div
            v-if="isAssetsExpanded"
            class="pl-4 mt-1 space-y-1 border-l border-neutral-200 dark:border-neutral-700"
          >
            <div class="flex items-center justify-between gap-4">
              <span class="text-xs text-muted">Carteira de investimento:</span>
              <span class="text-xs text-default">{{ formatCurrency(carteiraInvestimento) }}</span>
            </div>
            <div class="flex items-center justify-between gap-4">
              <span class="text-xs text-muted">Outros Ativos:</span>
              <span class="text-xs text-default">{{ formatCurrency(outrosAtivos) }}</span>
            </div>
          </div>
        </Transition>
      </div>

      <!-- PASSIVOS (colapsável) -->
      <div>
        <button
          type="button"
          class="flex items-center justify-between w-full gap-4 group"
          @click="toggleLiabilities"
        >
          <span class="flex items-center gap-1 text-xs text-muted">
            <UIcon
              name="i-lucide-chevron-right"
              class="w-3 h-3 transition-transform duration-200"
              :class="{ 'rotate-90': isLiabilitiesExpanded }"
            />
            Passivos:
          </span>
          <span class="text-xs font-medium text-red-500">{{ formatCurrency(totalPassivos) }}</span>
        </button>

        <!-- Detalhes dos Passivos -->
        <Transition name="collapse">
          <div
            v-if="isLiabilitiesExpanded"
            class="pl-4 mt-1 space-y-1 border-l border-neutral-200 dark:border-neutral-700"
          >
            <div
              v-if="hasNaniinvestSaldo"
              class="flex items-center justify-between gap-4"
            >
              <span class="text-xs text-muted">Ações Naniinvest:</span>
              <span class="text-xs text-red-500">{{ formatCurrency(naniinvestSaldo) }}</span>
            </div>
            <div class="flex items-center justify-between gap-4">
              <span class="text-xs text-muted">Outros Passivos:</span>
              <span class="text-xs text-red-500">{{ formatCurrency(outrosPassivos) }}</span>
            </div>
          </div>
        </Transition>
      </div>

      <!-- Património Líquido -->
      <div class="flex items-center justify-between pt-1 gap-4">
        <span class="text-xs text-muted">Património Líquido:</span>
        <span class="text-xs font-medium text-default">{{ formatCurrency(patrimonioLiquido) }}</span>
      </div>

      <!-- % PL/Passivos -->
      <div class="flex items-center justify-between gap-4">
        <span class="text-xs text-muted">% PL/Passivos:</span>
        <span class="text-xs font-medium text-default">{{ formatPercent(plPassivosRatio) }}</span>
      </div>

      <!-- Financial Runway / Saúde Financeira -->
      <div class="flex items-center justify-between pt-2 border-t border-neutral-200 dark:border-neutral-800 gap-4">
        <span class="text-xs text-muted">Saúde Financeira:</span>
        <Transition
          name="fade"
          mode="out-in"
        >
          <span
            v-if="isFullyLoaded"
            :key="formattedRunway"
            class="text-xs font-medium"
            :class="statusColor"
          >{{ formattedRunway }}</span>
          <span
            v-else
            class="text-xs text-muted animate-pulse"
          >A calcular...</span>
        </Transition>
      </div>
    </div>
  </UCard>
</template>

<style scoped>
/* Transição suave para a Saúde Financeira */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Transição para colapsar/expandir */
.collapse-enter-active,
.collapse-leave-active {
  transition: all 0.2s ease;
  overflow: hidden;
}

.collapse-enter-from,
.collapse-leave-to {
  opacity: 0;
  max-height: 0;
  margin-top: 0;
}

.collapse-enter-to,
.collapse-leave-from {
  opacity: 1;
  max-height: 100px;
}
</style>
