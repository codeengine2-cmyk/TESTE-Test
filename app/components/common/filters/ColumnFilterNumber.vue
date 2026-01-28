<script setup lang="ts">
import { ref, watch } from 'vue'
import type { NumberRangeFilterValue } from '~/composables/useTableColumnFilters'

const props = defineProps<{
  modelValue?: NumberRangeFilterValue
  isCurrency?: boolean
  isPercent?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: NumberRangeFilterValue]
}>()

const minValue = ref<number | null>(props.modelValue?.min ?? null)
const maxValue = ref<number | null>(props.modelValue?.max ?? null)

const emitUpdate = () => {
  emit('update:modelValue', {
    min: minValue.value,
    max: maxValue.value
  })
}

watch([minValue, maxValue], () => {
  emitUpdate()
})

watch(() => props.modelValue, (newValue) => {
  if (newValue?.min !== minValue.value) {
    minValue.value = newValue?.min ?? null
  }
  if (newValue?.max !== maxValue.value) {
    maxValue.value = newValue?.max ?? null
  }
})

const suffix = props.isPercent ? '%' : undefined
</script>

<template>
  <div class="space-y-3">
    <div class="space-y-1">
      <label class="text-xs text-neutral-600 dark:text-neutral-400">Mínimo</label>
      <UInput
        id="filter-number-min"
        v-model.number="minValue"
        name="filter-number-min"
        type="number"
        step="any"
        size="sm"
        placeholder="Min"
        class="w-full"
      >
        <template
          v-if="suffix"
          #trailing
        >
          <span class="text-xs text-neutral-500">{{ suffix }}</span>
        </template>
      </UInput>
    </div>
    <div class="space-y-1">
      <label class="text-xs text-neutral-600 dark:text-neutral-400">Máximo</label>
      <UInput
        id="filter-number-max"
        v-model.number="maxValue"
        name="filter-number-max"
        type="number"
        step="any"
        size="sm"
        placeholder="Max"
        class="w-full"
      >
        <template
          v-if="suffix"
          #trailing
        >
          <span class="text-xs text-neutral-500">{{ suffix }}</span>
        </template>
      </UInput>
    </div>
  </div>
</template>
