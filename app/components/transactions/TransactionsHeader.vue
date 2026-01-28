<script setup lang="ts">
import type { TransactionDetail } from '~/types/shared/Transaction'
import { useTransactionsTotals } from '~/composables/transactions/useTransactionsTotals'
import { useFormatters } from '~/composables/useFormatters'
import { useDividends } from '~/composables/transactions/useDividends'
import { useCoupons } from '~/composables/transactions/useCoupons'

const props = defineProps<{
  isGestor: boolean
  filteredTransactions: TransactionDetail[]
  showColumnFilters?: boolean
}>()

const emit = defineEmits<{
  'new-transaction': []
  'open-filters': []
  'export': []
  'update-dividends': []
  'update-coupons': []
  'toggle-filters': []
}>()

// Composable para processar dividendos
const { processarDividendos, loading: loadingDividendos } = useDividends()
// Composable para processar cupões
const { atualizarHistoricoCupoes, loading: loadingCupoes } = useCoupons()
const toast = useToast()

// Função para atualizar dividendos
async function handleUpdateDividends() {
  const result = await processarDividendos()

  if (result) {
    toast.add({
      title: 'Dividendos atualizados',
      description: `${result.transacoes_criadas} transações criadas de ${result.dividendos_processados} dividendos processados.`,
      color: 'success'
    })
    // Emitir evento para que o componente pai possa atualizar a lista
    emit('update-dividends')
  } else {
    toast.add({
      title: 'Erro ao atualizar dividendos',
      description: 'Ocorreu um erro ao processar os dividendos. Tente novamente.',
      color: 'error'
    })
  }
}

// Função para atualizar cupões
async function handleUpdateCoupons() {
  const result = await atualizarHistoricoCupoes()

  if (result) {
    toast.add({
      title: 'Cupões atualizados',
      description: `${result.transacoes_cupoes_inseridas} transações criadas de ${result.cupoes_snapshots_criados} cupões processados.`,
      color: 'success'
    })
    // Emitir evento para que o componente pai possa atualizar a lista
    emit('update-coupons')
  } else {
    toast.add({
      title: 'Erro ao atualizar cupões',
      description: 'Ocorreu um erro ao processar os cupões. Tente novamente.',
      color: 'error'
    })
  }
}

// Menu de ações adicionais
const moreActionsItems = computed(() => [
  [
    {
      label: loadingDividendos.value ? 'A processar...' : 'Atualizar dividendos',
      icon: loadingDividendos.value ? 'i-lucide-loader-circle' : 'i-lucide-coins',
      disabled: loadingDividendos.value,
      onSelect: handleUpdateDividends
    },
    {
      label: loadingCupoes.value ? 'A processar...' : 'Atualizar Cupões',
      icon: loadingCupoes.value ? 'i-lucide-loader-circle' : 'i-lucide-percent',
      disabled: loadingCupoes.value,
      onSelect: handleUpdateCoupons
    }
  ]
])

// Calcular totais das transações filtradas
const transactionsRef = computed(() => props.filteredTransactions)
const { totals } = useTransactionsTotals(transactionsRef)
const { formatCurrency } = useFormatters()

// Carousel Logic
const currentSlide = ref(0)
const slides = computed(() => [
  {
    label: 'Compras',
    value: totals.value.totalCompras,
    count: totals.value.countCompras,
    colorClass: ''
  },
  {
    label: 'Vendas',
    value: totals.value.totalVendas,
    count: totals.value.countVendas,
    colorClass: ''
  },
  {
    label: 'Dividendos',
    value: totals.value.totalDividendos,
    count: totals.value.countDividendos,
    colorClass: ''
  },
  {
    label: 'Juros',
    value: totals.value.totalJuros,
    count: totals.value.countJuros,
    colorClass: ''
  },
  {
    label: 'Margem de Venda',
    value: totals.value.totalMargemVenda,
    count: totals.value.countVendas,
    colorClass: ''
  }
])

const nextSlide = () => {
  currentSlide.value = (currentSlide.value + 1) % slides.value.length
}

const prevSlide = () => {
  currentSlide.value = (currentSlide.value - 1 + slides.value.length) % slides.value.length
}

const currentSlideData = computed(() => slides.value[currentSlide.value]!)
</script>

<template>
  <div class="flex flex-col xl:flex-row xl:justify-between xl:items-center gap-4 min-w-0">
    <!-- Totais: Grid em Tablet/Desktop, Carrossel apenas em Mobile (<sm) -->

    <!-- Grid de Totais (Tablet e Desktop: >= sm) -->
    <div class="hidden sm:flex items-center gap-4 xl:gap-6 shrink-0 min-w-0 overflow-x-auto">
      <div class="flex flex-col shrink-0 min-w-0">
        <span class="text-xs text-neutral-500 dark:text-neutral-400">Compras</span>
        <span class="text-sm font-semibold whitespace-nowrap">
          {{ formatCurrency(Math.round(totals.totalCompras)) }}
        </span>
        <span class="text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">{{ totals.countCompras }} transações</span>
      </div>
      <div class="flex flex-col shrink-0 min-w-0">
        <span class="text-xs text-neutral-500 dark:text-neutral-400">Vendas</span>
        <span class="text-sm font-semibold whitespace-nowrap">
          {{ formatCurrency(Math.round(totals.totalVendas)) }}
        </span>
        <span class="text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">{{ totals.countVendas }} transações</span>
      </div>
      <div class="flex flex-col shrink-0 min-w-0">
        <span class="text-xs text-neutral-500 dark:text-neutral-400">Dividendos</span>
        <span class="text-sm font-semibold whitespace-nowrap">
          {{ formatCurrency(Math.round(totals.totalDividendos)) }}
        </span>
        <span class="text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">{{ totals.countDividendos }} transações</span>
      </div>
      <div class="flex flex-col shrink-0 min-w-0">
        <span class="text-xs text-neutral-500 dark:text-neutral-400">Juros</span>
        <span class="text-sm font-semibold whitespace-nowrap">
          {{ formatCurrency(Math.round(totals.totalJuros)) }}
        </span>
        <span class="text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">{{ totals.countJuros }} transações</span>
      </div>
      <div class="flex flex-col shrink-0 min-w-0">
        <span class="text-xs text-neutral-500 dark:text-neutral-400">Margem de Venda</span>
        <span class="text-sm font-semibold whitespace-nowrap">
          {{ formatCurrency(Math.round(totals.totalMargemVenda)) }}
        </span>
        <span class="text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">{{ totals.countVendas }} transações</span>
      </div>
    </div>

    <!-- Carrossel Mobile (apenas < sm = 640px) -->
    <div class="flex sm:hidden items-center justify-between w-full bg-neutral-50 dark:bg-neutral-800/50 p-4 rounded-lg border border-neutral-200 dark:border-neutral-800">
      <UButton
        icon="i-lucide-chevron-left"
        color="neutral"
        variant="ghost"
        size="sm"
        @click="prevSlide"
      />

      <div class="flex flex-col items-center">
        <span class="text-xs text-neutral-500 dark:text-neutral-400">{{ currentSlideData.label }}</span>
        <span
          class="text-lg font-semibold whitespace-nowrap"
          :class="currentSlideData.colorClass"
        >
          {{ formatCurrency(Math.round(currentSlideData.value)) }}
        </span>
        <span class="text-xs text-neutral-500 dark:text-neutral-400">{{ currentSlideData.count }} transações</span>
      </div>

      <UButton
        icon="i-lucide-chevron-right"
        color="neutral"
        variant="ghost"
        size="sm"
        @click="nextSlide"
      />
    </div>

    <!-- Ações: Filtro e Botões -->
    <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 min-w-fit pr-2">
      <div class="flex gap-2 shrink-0 min-w-fit flex-nowrap">
        <!-- Botão de Exportação -->
        <UButton
          icon="i-lucide-download"
          color="neutral"
          variant="outline"
          size="md"
          class="shrink-0"
          aria-label="Exportar para Excel"
          @click="$emit('export')"
        />

        <!-- Botão Toggle Filtros -->
        <UButton
          :icon="showColumnFilters ? 'i-lucide-filter' : 'i-lucide-filter'"
          :color="showColumnFilters ? 'primary' : 'error'"
          variant="outline"
          size="md"
          class="shrink-0"
          :aria-label="showColumnFilters ? 'Esconder filtros' : 'Mostrar filtros'"
          @click="$emit('toggle-filters')"
        />

        <!-- Botão Configurar -->
        <UButton
          icon="i-lucide-settings-2"
          color="neutral"
          variant="outline"
          size="md"
          class="shrink-0"
          aria-label="Configurar colunas"
          @click="$emit('open-filters')"
        />

        <!-- Botão Nova Transação -->
        <UButton
          icon="i-lucide-plus"
          label="Nova Transação"
          size="md"
          class="shrink-0 whitespace-nowrap"
          @click="$emit('new-transaction')"
        />

        <!-- Menu de Ações Adicionais -->
        <UDropdownMenu
          :items="moreActionsItems"
          :content="{ align: 'end' }"
        >
          <UButton
            icon="i-lucide-ellipsis-vertical"
            color="neutral"
            variant="outline"
            size="md"
            class="shrink-0"
            aria-label="Mais ações"
          />
        </UDropdownMenu>
      </div>
    </div>
  </div>
</template>
