<script setup lang="ts">
interface NavigationOption {
  value: string
  label: string
  icon?: string // Novo campo opcional para ícone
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

// Função para obter classes ativas
const getActiveClasses = () => {
  const colorMap = {
    primary: 'bg-primary-500 text-white',
    secondary: 'bg-secondary-500 text-white',
    success: 'bg-green-500 text-white',
    warning: 'bg-yellow-500 text-white',
    error: 'bg-red-500 text-white'
  }
  return colorMap[_props.color] || colorMap.primary
}

// Função para obter classes inativas
const getInactiveClasses = () => {
  return 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
}
</script>

<template>
  <!-- Container com scroll horizontal em mobile -->
  <div class="overflow-x-auto scrollbar-hide -mx-4 px-4 md:mx-0 md:px-0">
    <div class="inline-flex gap-2 min-w-max md:min-w-0 md:flex-wrap">
      <UButton
        v-for="option in options"
        :key="option.value"
        :class="[
          'px-4 py-2 md:px-6 md:py-3 transition-all duration-200 font-medium whitespace-nowrap cursor-pointer',
          modelValue === option.value
            ? `${getActiveClasses()} rounded-2xl`
            : `${getInactiveClasses()} bg-transparent hover:bg-transparent rounded-2xl`
        ]"
        :variant="modelValue === option.value ? 'solid' : 'ghost'"
        :color="modelValue === option.value ? color : 'neutral'"
        :size="size"
        @click="handleOptionClick(option.value)"
      >
        <template v-if="option.icon">
          <UIcon
            :name="option.icon"
            class="w-4 h-4 mr-1"
          />
        </template>
        {{ option.label }}
      </UButton>
    </div>
  </div>
</template>

<style scoped>
/* Esconder scrollbar mas manter funcionalidade de scroll */
.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.scrollbar-hide::-webkit-scrollbar {
  display: none;
}
</style>
