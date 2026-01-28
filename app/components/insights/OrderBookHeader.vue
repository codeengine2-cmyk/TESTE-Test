<script setup lang="ts">
import type { OrderBookDisplay } from '~/types/shared/OrderBook'
import { useFormatters } from '~/composables/useFormatters'

const props = defineProps<{
  filteredOrderBook: OrderBookDisplay[]
  showColumnFilters: boolean
}>()

const _emit = defineEmits<{
  'open-filters': []
  'export': []
  'toggle-filters': []
}>()

const { formatCurrency, formatNumber } = useFormatters()

// Calcular indicadores baseados nos dados filtrados
const indicators = computed(() => {
  const data = props.filteredOrderBook

  const qtdCompra = data.reduce((sum, item) => sum + (item['Quantidade_Compra'] || 0), 0)
  const qtdVenda = data.reduce((sum, item) => sum + (item['Quantidade_Venda'] || 0), 0)
  const volumeCompra = data.reduce((sum, item) => sum + (item.total_compra || 0), 0)
  const volumeVenda = data.reduce((sum, item) => sum + (item.total_venda || 0), 0)

  return {
    qtdCompra,
    qtdVenda,
    volumeCompra,
    volumeVenda
  }
})

// Carousel Logic para Mobile
const currentSlide = ref(0)
const slides = computed(() => [
  {
    label: 'Qtd Compra',
    value: indicators.value.qtdCompra,
    formatter: formatNumber,
    colorClass: ''
  },
  {
    label: 'Qtd Venda',
    value: indicators.value.qtdVenda,
    formatter: formatNumber,
    colorClass: ''
  },
  {
    label: 'Volume Compra',
    value: Math.round(indicators.value.volumeCompra),
    formatter: formatCurrency,
    colorClass: ''
  },
  {
    label: 'Volume Venda',
    value: Math.round(indicators.value.volumeVenda),
    formatter: formatCurrency,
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
  <div class="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4">
    <!-- Indicadores: Grid em Tablet/Desktop, Carrossel apenas em Mobile (<sm) -->

    <!-- Grid de Indicadores (Tablet e Desktop: >= sm) -->
    <div class="hidden sm:flex items-center gap-6 shrink-0">
      <div class="flex flex-col shrink-0">
        <span class="text-xs text-neutral-500 dark:text-neutral-400">Qtd Compra</span>
        <span class="text-sm font-semibold whitespace-nowrap">
          {{ formatNumber(indicators.qtdCompra) }}
        </span>
      </div>
      <div class="flex flex-col shrink-0">
        <span class="text-xs text-neutral-500 dark:text-neutral-400">Qtd Venda</span>
        <span class="text-sm font-semibold whitespace-nowrap">
          {{ formatNumber(indicators.qtdVenda) }}
        </span>
      </div>
      <div class="flex flex-col shrink-0">
        <span class="text-xs text-neutral-500 dark:text-neutral-400">Volume Compra</span>
        <span class="text-sm font-semibold whitespace-nowrap">
          {{ formatCurrency(Math.round(indicators.volumeCompra)) }}
        </span>
      </div>
      <div class="flex flex-col shrink-0">
        <span class="text-xs text-neutral-500 dark:text-neutral-400">Volume Venda</span>
        <span class="text-sm font-semibold whitespace-nowrap">
          {{ formatCurrency(Math.round(indicators.volumeVenda)) }}
        </span>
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
          {{ currentSlideData.formatter(currentSlideData.value) }}
        </span>
      </div>

      <UButton
        icon="i-lucide-chevron-right"
        color="neutral"
        variant="ghost"
        size="sm"
        @click="nextSlide"
      />
    </div>

    <!-- Ações -->
    <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
      <div class="flex gap-2 shrink-0 min-w-fit">
        <!-- Botão de Exportação -->
        <UButton
          icon="i-lucide-download"
          color="neutral"
          variant="outline"
          size="md"
          aria-label="Exportar para Excel"
          @click="$emit('export')"
        />

        <!-- Botão Toggle Filtros -->
        <UButton
          :icon="showColumnFilters ? 'i-lucide-filter' : 'i-lucide-filter'"
          :color="showColumnFilters ? 'primary' : 'error'"
          variant="outline"
          size="md"
          :aria-label="showColumnFilters ? 'Esconder filtros' : 'Mostrar filtros'"
          @click="$emit('toggle-filters')"
        />

        <!-- Botão Configurar -->
        <UButton
          icon="i-lucide-settings-2"
          color="neutral"
          variant="outline"
          size="md"
          aria-label="Configurar colunas"
          @click="$emit('open-filters')"
        />
      </div>
    </div>
  </div>
</template>
