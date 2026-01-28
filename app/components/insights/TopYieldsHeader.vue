<script setup lang="ts">
import type { TopYieldItem } from '~/composables/insights/useTopYields'
import { useFormatters } from '~/composables/useFormatters'

const props = defineProps<{
  data: TopYieldItem[]
  type: 'highest' | 'lowest'
  showColumnFilters: boolean
}>()

const emit = defineEmits<{
  'export': []
  'toggle-filters': []
}>()

const { formatNumber, formatPercent } = useFormatters()

// Calcular indicadores baseados nos dados
const indicators = computed(() => {
  const data = props.data

  // Somar quantidades e yields médios
  const totalQuantidade = data.reduce((sum, item) => sum + item.quantidade, 0)
  const avgYield = data.length > 0 ? data.reduce((sum, item) => sum + item.yield, 0) / data.length : 0
  const totalVNUA = data.reduce((sum, item) => sum + item.vnua, 0)

  // Melhor yield (maior para highest, menor para lowest)
  const bestYield = data.length > 0
    ? props.type === 'highest'
      ? Math.max(...data.map(item => item.yield))
      : Math.min(...data.map(item => item.yield))
    : 0

  return {
    totalQuantidade,
    avgYield,
    totalVNUA,
    bestYield
  }
})

// Carousel Logic para Mobile
const currentSlide = ref(0)
const slides = computed(() => [
  {
    label: 'Qtd Total',
    value: indicators.value.totalQuantidade,
    formatter: formatNumber,
    colorClass: ''
  },
  {
    label: 'Yield Médio',
    value: indicators.value.avgYield,
    formatter: formatPercent,
    colorClass: props.type === 'highest' ? 'text-green-600 dark:text-green-400' : 'text-blue-600 dark:text-blue-400'
  },
  {
    label: 'Melhor Yield',
    value: indicators.value.bestYield,
    formatter: formatPercent,
    colorClass: props.type === 'highest' ? 'text-green-600 dark:text-green-400' : 'text-blue-600 dark:text-blue-400'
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
    <!-- Indicadores e Ações -->
    <div class="flex flex-col lg:flex-row lg:items-center gap-4">
      <!-- Indicadores: Grid em Tablet/Desktop, Carrossel apenas em Mobile (<sm) -->
      <!-- Grid de Indicadores (Tablet e Desktop: >= sm) -->
      <div class="hidden sm:flex items-center gap-6 shrink-0">
        <div class="flex flex-col shrink-0">
          <span class="text-xs text-neutral-500 dark:text-neutral-400">Qtd Total</span>
          <span class="text-sm font-semibold whitespace-nowrap">
            {{ formatNumber(indicators.totalQuantidade) }}
          </span>
        </div>
        <div class="flex flex-col shrink-0">
          <span class="text-xs text-neutral-500 dark:text-neutral-400">Yield Médio</span>
          <span
            class="text-sm font-semibold whitespace-nowrap"
            :class="type === 'highest' ? 'text-green-600 dark:text-green-400' : 'text-blue-600 dark:text-blue-400'"
          >
            {{ formatPercent(indicators.avgYield) }}
          </span>
        </div>
        <div class="flex flex-col shrink-0">
          <span class="text-xs text-neutral-500 dark:text-neutral-400">Melhor Yield</span>
          <span
            class="text-sm font-semibold whitespace-nowrap"
            :class="type === 'highest' ? 'text-green-600 dark:text-green-400' : 'text-blue-600 dark:text-blue-400'"
          >
            {{ formatPercent(indicators.bestYield) }}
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
          @click="emit('export')"
        />

        <!-- Botão Toggle Filtros -->
        <UButton
          :icon="showColumnFilters ? 'i-lucide-filter' : 'i-lucide-filter'"
          :color="showColumnFilters ? 'primary' : 'error'"
          variant="outline"
          size="md"
          :aria-label="showColumnFilters ? 'Esconder filtros' : 'Mostrar filtros'"
          @click="emit('toggle-filters')"
        />
      </div>
    </div>
  </div>
</template>
