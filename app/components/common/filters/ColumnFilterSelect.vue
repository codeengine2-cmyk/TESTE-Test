<script setup lang="ts">
import { ref, watch } from 'vue'
import type { SelectFilterValue } from '~/composables/useTableColumnFilters'

const props = defineProps<{
  modelValue?: SelectFilterValue
  options: string[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: SelectFilterValue]
}>()

const selectedOptions = ref<string[]>(props.modelValue?.selected || [])

const toggleOption = (option: string) => {
  const index = selectedOptions.value.indexOf(option)
  if (index === -1) {
    selectedOptions.value = [...selectedOptions.value, option]
  } else {
    selectedOptions.value = selectedOptions.value.filter(o => o !== option)
  }
}

const isSelected = (option: string): boolean => {
  return selectedOptions.value.includes(option)
}

watch(selectedOptions, (newValue) => {
  emit('update:modelValue', { selected: newValue })
}, { deep: true })

watch(() => props.modelValue, (newValue) => {
  if (JSON.stringify(newValue?.selected) !== JSON.stringify(selectedOptions.value)) {
    selectedOptions.value = newValue?.selected || []
  }
})
</script>

<template>
  <div class="space-y-2">
    <label class="text-xs text-neutral-600 dark:text-neutral-400">Selecionar</label>
    <div class="space-y-1 max-h-40 overflow-y-auto">
      <label
        v-for="option in options"
        :key="option"
        class="flex items-center gap-2 p-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
      >
        <UCheckbox
          :id="`filter-select-${option}`"
          :model-value="isSelected(option)"
          :name="`filter-select-${option}`"
          @update:model-value="toggleOption(option)"
        />
        <span class="text-sm text-neutral-700 dark:text-neutral-300">{{ option }}</span>
      </label>
    </div>
  </div>
</template>
