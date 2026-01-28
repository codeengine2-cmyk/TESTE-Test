<script setup lang="ts">
import { ref, watch } from 'vue'
import type { TextFilterValue } from '~/composables/useTableColumnFilters'

const props = defineProps<{
  modelValue?: TextFilterValue
  placeholder?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: TextFilterValue]
}>()

const inputValue = ref(props.modelValue?.value || '')

watch(inputValue, (newValue) => {
  emit('update:modelValue', { value: newValue })
})

watch(() => props.modelValue, (newValue) => {
  if (newValue?.value !== inputValue.value) {
    inputValue.value = newValue?.value || ''
  }
})
</script>

<template>
  <div class="space-y-2">
    <label class="text-xs text-neutral-600 dark:text-neutral-400">Contém</label>
    <UInput
      id="filter-text-input"
      v-model="inputValue"
      name="filter-text-input"
      :placeholder="placeholder || 'Pesquisar...'"
      icon="i-lucide-search"
      size="sm"
      class="w-full"
    />
  </div>
</template>
