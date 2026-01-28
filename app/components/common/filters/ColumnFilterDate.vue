<script setup lang="ts">
import { ref, watch } from 'vue'
import type { DateRangeFilterValue } from '~/composables/useTableColumnFilters'

const props = defineProps<{
  modelValue?: DateRangeFilterValue
}>()

const emit = defineEmits<{
  'update:modelValue': [value: DateRangeFilterValue]
}>()

const fromDate = ref(props.modelValue?.from || null)
const toDate = ref(props.modelValue?.to || null)

const emitUpdate = () => {
  emit('update:modelValue', {
    from: fromDate.value,
    to: toDate.value
  })
}

watch([fromDate, toDate], () => {
  emitUpdate()
})

watch(() => props.modelValue, (newValue) => {
  if (newValue?.from !== fromDate.value) {
    fromDate.value = newValue?.from || null
  }
  if (newValue?.to !== toDate.value) {
    toDate.value = newValue?.to || null
  }
})
</script>

<template>
  <div class="space-y-3">
    <div class="space-y-1">
      <label class="text-xs text-neutral-600 dark:text-neutral-400">De</label>
      <UInput
        id="filter-date-from"
        v-model="fromDate"
        name="filter-date-from"
        type="date"
        size="sm"
        class="w-full"
      />
    </div>
    <div class="space-y-1">
      <label class="text-xs text-neutral-600 dark:text-neutral-400">Até</label>
      <UInput
        id="filter-date-to"
        v-model="toDate"
        name="filter-date-to"
        type="date"
        size="sm"
        class="w-full"
      />
    </div>
  </div>
</template>
