<script setup lang="ts">
import VChart from 'vue-echarts'
import type { EChartsOption } from 'echarts'
import { format, subDays, subMonths, subYears } from 'date-fns'
import { storeToRefs } from 'pinia'
import { usePortfolioStore } from '~/stores/portfolio'
import { useFormatters } from '~/composables/useFormatters'

type PeriodKey = '1D' | '5D' | '1M' | '1A' | '5A' | 'MAX'

const portfolioStore = usePortfolioStore()
const { selectedDate, selectedClientId } = storeToRefs(portfolioStore)
const { formatCurrency } = useFormatters()

const period = ref<PeriodKey>('1A')

const periodOptions: Array<{ key: PeriodKey, label: string }> = [
  { key: '1D', label: '1D' },
  { key: '5D', label: '5D' },
  { key: '1M', label: '1M' },
  { key: '1A', label: '1A' },
  { key: '5A', label: '5A' },
  { key: 'MAX', label: 'Máx.' }
]

const range = computed(() => {
  const end = selectedDate.value
  let start: Date
  switch (period.value) {
    case '1D':
      start = subDays(end, 1)
      break
    case '5D':
      start = subDays(end, 5)
      break
    case '1M':
      start = subMonths(end, 1)
      break
    case '1A':
      start = subYears(end, 1)
      break
    case '5A':
      start = subYears(end, 5)
      break
    case 'MAX':
    default:
      start = subYears(end, 10)
      break
  }

  return {
    start: format(start, 'yyyy-MM-dd'),
    end: format(end, 'yyyy-MM-dd')
  }
})

const loading = ref(false)
const points = ref<Array<{ date: string, value: number | null }>>([])

async function load() {
  loading.value = true
  try {
    const res = await $fetch<{ points: Array<{ date: string, value: number | null }> }>('/api/portfolio/history', {
      query: {
        start: range.value.start,
        end: range.value.end,
        clientId: selectedClientId.value ?? undefined
      }
    })
    points.value = (res?.points || [])
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
  } catch (e) {
    console.error('Erro ao carregar histórico do portfólio:', e)
    points.value = []
  } finally {
    loading.value = false
  }
}

watch([range, selectedClientId], () => {
  load()
}, { immediate: true })

const xData = computed(() => points.value.map(p => p.date))
const yData = computed(() => points.value.map(p => (p.value === null || Number.isNaN(p.value) ? null : p.value)))

const option = computed<EChartsOption>(() => {
  return {
    tooltip: {
      trigger: 'axis',
      formatter: (params: unknown) => {
        // ECharts passes an array for axis-triggered tooltips
        const arr = Array.isArray(params) ? params : [params]
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const first = arr[0] as any
        const date = String(first?.axisValue ?? '')
        const value = first?.data
        return `${date}: ${typeof value === 'number' ? formatCurrency(value) : '-'}`
      }
    },
    grid: { left: 12, right: 12, top: 12, bottom: 24, containLabel: true },
    xAxis: {
      type: 'category',
      data: xData.value,
      boundaryGap: false,
      axisLabel: { hideOverlap: true }
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        formatter: (v: number) => {
          // Compact display; keep site formatting intact
          return v >= 1000000 ? `${Math.round(v / 1000000)}M` : (v >= 1000 ? `${Math.round(v / 1000)}k` : String(Math.round(v)))
        }
      },
      splitLine: { show: true }
    },
    dataZoom: [
      { type: 'inside', zoomOnMouseWheel: true, moveOnMouseMove: true },
      { type: 'slider', height: 18, bottom: 0, showDetail: false }
    ],
    series: [
      {
        name: 'Valor do Portfolio',
        type: 'line',
        smooth: true,
        connectNulls: true,
        showSymbol: false,
        areaStyle: {},
        data: yData.value
      }
    ]
  }
})
</script>

<template>
  <UCard
    :ui="{
      root: 'w-full bg-white dark:bg-neutral-900 ring-1 ring-neutral-200 dark:ring-neutral-800',
      header: 'px-3 py-2 sm:px-4',
      body: 'px-3 py-3 sm:px-4'
    }"
    class="mb-6"
  >
    <template #header>
      <div class="flex items-center justify-between gap-4">
        <div class="flex items-center gap-2">
          <h3 class="text-xs font-medium text-default">
            Desempenho da Carteira
          </h3>
          <span
            v-if="loading"
            class="text-xs text-muted"
          >
            A carregar...
          </span>
        </div>

        <div class="flex items-center gap-1">
          <UButton
            v-for="opt in periodOptions"
            :key="opt.key"
            :label="opt.label"
            size="xs"
            color="neutral"
            :variant="period === opt.key ? 'solid' : 'ghost'"
            @click="period = opt.key"
          />
        </div>
      </div>
    </template>

    <ClientOnly>
      <div class="w-full">
        <VChart
          :option="option"
          autoresize
          class="w-full h-[260px] sm:h-[320px]"
        />
      </div>
      <template #fallback>
        <div class="h-[260px] sm:h-[320px]" />
      </template>
    </ClientOnly>
  </UCard>
</template>
