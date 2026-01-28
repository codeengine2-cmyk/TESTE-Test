<script setup lang="ts">
export interface ViewTabItem {
  value: string
  label: string
  icon: string
}

defineProps<{
  modelValue: string
  items: ViewTabItem[]
  centered?: boolean
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info' | 'neutral'
}>()

defineEmits<{
  'update:modelValue': [value: string | number]
}>()
</script>

<template>
  <div :class="['mb-6', centered ? 'flex justify-center' : '']">
    <UTabs
      :model-value="modelValue"
      :items="items"
      :content="false"
      :color="color"
      variant="link"
      @update:model-value="$emit('update:modelValue', $event)"
    />
  </div>
</template>
