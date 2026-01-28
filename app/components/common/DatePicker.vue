<script setup lang="ts">
import { CalendarDate, getLocalTimeZone } from '@internationalized/date'

const props = defineProps<{
  modelValue?: Date
  placeholder?: string
  color?: 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info' | 'neutral'
}>()

const emit = defineEmits<{
  'update:modelValue': [value: Date]
}>()

const isOpen = ref(false)
const inputValue = ref('')

// Formata data para exibição (dd/mm/yyyy)
const formatDateDisplay = (date: Date) => {
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  return `${day}/${month}/${year}`
}

// Converte Date para CalendarDate
const calendarValue = computed(() => {
  if (!props.modelValue) return undefined
  const date = props.modelValue
  return new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate())
})

// Atualiza inputValue quando modelValue muda
watch(() => props.modelValue, (newVal) => {
  if (newVal) {
    inputValue.value = formatDateDisplay(newVal)
  } else {
    inputValue.value = ''
  }
}, { immediate: true })

// Processa input manual
const handleInputUpdate = (value: string) => {
  inputValue.value = value

  // Tenta parsear a data (formato dd/mm/yyyy)
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (match && match[1] && match[2] && match[3]) {
    const day = match[1]
    const month = match[2]
    const year = match[3]
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day))

    // Valida se a data é válida
    if (!isNaN(date.getTime())) {
      emit('update:modelValue', date)
    }
  }
}

// Seleciona data do calendário
const handleSelect = (date: unknown) => {
  if (!date || typeof date !== 'object' || !('toDate' in date)) return
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jsDate = (date as any).toDate(getLocalTimeZone())
  emit('update:modelValue', jsDate)
  isOpen.value = false // Fecha o calendário
}
</script>

<template>
  <UPopover
    v-model:open="isOpen"
    class="w-full"
  >
    <template #anchor>
      <UInput
        v-model="inputValue"
        :placeholder="placeholder || 'dd/mm/aaaa'"
        icon="i-lucide-calendar"
        :color="color"
        class="w-full"
        @update:model-value="handleInputUpdate"
        @focus="isOpen = true"
      />
    </template>

    <template #content>
      <UCalendar
        :model-value="calendarValue"
        :color="color"
        @update:model-value="handleSelect"
      />
    </template>
  </UPopover>
</template>
