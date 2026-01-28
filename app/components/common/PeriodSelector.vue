<script setup lang="ts">
import DatePicker from '~/components/common/DatePicker.vue'

// Tipos de período disponíveis
type PeriodType = 'today' | '7d' | 'mtd' | '1m' | '3m' | '6m' | 'ytd' | '1y' | 'custom'

interface Props {
  modelValue?: PeriodType
  showCustom?: boolean
  startDate?: string | null
  endDate?: string | null
}

interface Emits {
  (e: 'update:modelValue', value: PeriodType): void
  (e: 'update:startDate' | 'update:endDate', value: string | null): void
  (e: 'applyCustom'): void
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: 'today',
  showCustom: true,
  startDate: null,
  endDate: null
})

const emit = defineEmits<Emits>()

// Opções de período
const periodOptions = [
  { value: 'today', label: 'Hoje' },
  { value: '7d', label: '7D' },
  { value: 'mtd', label: 'MTD' },
  { value: '1m', label: '1M' },
  { value: '3m', label: '3M' },
  { value: '6m', label: '6M' },
  { value: 'ytd', label: 'YTD' },
  { value: '1y', label: '1Y' }
]

// Estado local para datas customizadas (como Date objects)
const localStartDate = ref<Date | undefined>(props.startDate ? new Date(props.startDate) : undefined)
const localEndDate = ref<Date | undefined>(props.endDate ? new Date(props.endDate) : undefined)

// Sincronizar com props
watch(() => props.startDate, (val) => {
  localStartDate.value = val ? new Date(val) : undefined
})

watch(() => props.endDate, (val) => {
  localEndDate.value = val ? new Date(val) : undefined
})

// Selecionar período
const selectPeriod = (period: PeriodType) => {
  if (period === 'custom') {
    emit('update:modelValue', 'custom')
  } else {
    emit('update:modelValue', period)
  }
}

// Aplicar período customizado
const applyCustom = () => {
  // Converter Date para string no formato YYYY-MM-DD mantendo a data local
  const startStr = localStartDate.value
    ? `${localStartDate.value.getFullYear()}-${String(localStartDate.value.getMonth() + 1).padStart(2, '0')}-${String(localStartDate.value.getDate()).padStart(2, '0')}`
    : null
  const endStr = localEndDate.value
    ? `${localEndDate.value.getFullYear()}-${String(localEndDate.value.getMonth() + 1).padStart(2, '0')}-${String(localEndDate.value.getDate()).padStart(2, '0')}`
    : null

  emit('update:startDate', startStr)
  emit('update:endDate', endStr)
  emit('applyCustom')
}

// Cancelar período customizado
const cancelCustom = () => {
  localStartDate.value = undefined
  localEndDate.value = undefined
  emit('update:modelValue', 'today')
}

// Verificar se pode aplicar
const canApply = computed(() => {
  return localStartDate.value && localEndDate.value
})

// Função para calcular o período baseado na seleção
const calculatePeriodDates = (period: PeriodType): { start: Date, end: Date } | null => {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  switch (period) {
    case 'today':
      return { start: today, end: today }

    case '7d': {
      const start = new Date(today)
      start.setDate(start.getDate() - 6) // 7 dias incluindo hoje
      return { start, end: today }
    }

    case 'mtd': {
      const start = new Date(today.getFullYear(), today.getMonth(), 1)
      return { start, end: today }
    }

    case '1m': {
      const start = new Date(today)
      start.setMonth(start.getMonth() - 1)
      return { start, end: today }
    }

    case '3m': {
      const start = new Date(today)
      start.setMonth(start.getMonth() - 3)
      return { start, end: today }
    }

    case '6m': {
      const start = new Date(today)
      start.setMonth(start.getMonth() - 6)
      return { start, end: today }
    }

    case 'ytd': {
      const start = new Date(today.getFullYear(), 0, 1) // 1 de Janeiro
      return { start, end: today }
    }

    case '1y': {
      const start = new Date(today)
      start.setFullYear(start.getFullYear() - 1)
      return { start, end: today }
    }

    default:
      return null
  }
}

// Função para formatar data no formato dd/mm/aaaa
const formatDate = (date: Date): string => {
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  return `${day}/${month}/${year}`
}

// Computed para exibir o período calculado
const displayPeriod = computed(() => {
  if (props.modelValue === 'custom') {
    // Para período customizado, usar as datas selecionadas
    if (localStartDate.value && localEndDate.value) {
      return `${formatDate(localStartDate.value)} - ${formatDate(localEndDate.value)}`
    }
    return null
  }

  // Para períodos pré-definidos, calcular as datas
  const dates = calculatePeriodDates(props.modelValue)
  if (dates) {
    return `${formatDate(dates.start)} - ${formatDate(dates.end)}`
  }

  return null
})
</script>

<template>
  <UCard
    variant="soft"
    :ui="{
      body: 'p-3'
    }"
  >
    <div class="space-y-2">
      <!-- Título com Período -->
      <div class="flex items-center justify-between">
        <h3 class="text-xs font-medium text-muted">
          Período de Tempo
        </h3>
        <span
          v-if="displayPeriod"
          class="text-xs text-muted"
        >
          {{ displayPeriod }}
        </span>
      </div>

      <!-- Botões de Período -->
      <div class="flex items-center gap-1 flex-wrap">
        <UButton
          v-for="option in periodOptions"
          :key="option.value"
          :label="option.label"
          :variant="modelValue === option.value ? 'solid' : 'ghost'"
          color="primary"
          size="sm"
          class="transition-all duration-200"
          @click="selectPeriod(option.value as PeriodType)"
        />

        <UButton
          v-if="showCustom"
          label="Personalizado"
          :variant="modelValue === 'custom' ? 'solid' : 'ghost'"
          color="primary"
          size="sm"
          class="transition-all duration-200"
          @click="selectPeriod('custom')"
        />
      </div>

      <!-- Campos de Data Customizada (aparecem quando custom está selecionado) -->
      <div
        v-if="modelValue === 'custom'"
        class="flex items-end gap-2 pt-2 border-t border-default"
      >
        <div class="w-36">
          <label class="block text-xs font-medium mb-1 text-muted">Data Início</label>
          <DatePicker
            v-model="localStartDate"
            placeholder="dd/mm/aaaa"
            color="primary"
          />
        </div>

        <div class="w-36">
          <label class="block text-xs font-medium mb-1 text-muted">Data Fim</label>
          <DatePicker
            v-model="localEndDate"
            placeholder="dd/mm/aaaa"
            color="primary"
          />
        </div>

        <div class="flex gap-1">
          <UButton
            label="Aplicar"
            color="primary"
            size="sm"
            :disabled="!canApply"
            @click="applyCustom"
          />
          <UButton
            label="Cancelar"
            color="neutral"
            variant="ghost"
            size="sm"
            @click="cancelCustom"
          />
        </div>
      </div>
    </div>
  </UCard>
</template>
