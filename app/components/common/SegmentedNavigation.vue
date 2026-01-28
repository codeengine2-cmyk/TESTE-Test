<script setup lang="ts">
interface NavigationOption {
  value: string
  label: string
}

interface Props {
  /** Opção atualmente ativa */
  modelValue: string
  /** Lista de opções de navegação */
  options: NavigationOption[]
  /** Tamanho dos botões */
  size?: 'xs' | 'sm' | 'md' | 'lg'
  /** Cor dos botões ativos */
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'error'
}

const _props = withDefaults(defineProps<Props>(), {
  size: 'sm',
  color: 'primary'
})

const emit = defineEmits<{
  /** Emitido quando uma opção é selecionada */
  'update:modelValue': [value: string]
}>()

// Handler para mudança de opção
const handleOptionClick = (value: string) => {
  emit('update:modelValue', value)
}
</script>

<template>
  <div class="w-full border-b border-neutral-200 dark:border-neutral-800">
    <!-- Container com scroll horizontal para mobile -->
    <div class="overflow-x-auto scrollbar-hide">
      <div class="flex min-w-max">
        <UButton
          v-for="option in options"
          :key="option.value"
          :class="[
            'px-4 py-3 transition-all duration-200 border-b-2 rounded-none whitespace-nowrap flex-shrink-0 cursor-pointer',
            modelValue === option.value
              ? 'border-blue-500 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
          ]"
          variant="ghost"
          :size="size"
          @click="handleOptionClick(option.value)"
        >
          {{ option.label }}
        </UButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Esconder scrollbar mas manter funcionalidade de scroll */
.scrollbar-hide {
  -ms-overflow-style: none; /* Internet Explorer 10+ */
  scrollbar-width: none; /* Firefox */
}

.scrollbar-hide::-webkit-scrollbar {
  display: none; /* Safari e Chrome */
}

/* Garantir scroll suave no mobile */
.scrollbar-hide {
  scroll-behavior: smooth;
  -webkit-overflow-scrolling: touch;
}
</style>
