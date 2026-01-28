<script setup lang="ts">
import { computed } from 'vue'
import { useFlashEffects } from '~/composables/common/useFlashEffects'

interface Props {
  // ID único da linha (ex: ISIN)
  rowId: string | number
  // ID da coluna (ex: 'Preço_Compra')
  columnId: string
  // Classes adicionais (opcional)
  class?: string
}

const props = defineProps<Props>()

const { getCellFlashClasses } = useFlashEffects()

// Classes combinadas: flash + classes adicionais
const combinedClasses = computed(() => {
  const flashClasses = getCellFlashClasses(props.rowId, props.columnId)
  return props.class ? `${flashClasses} ${props.class}` : flashClasses
})
</script>

<template>
  <div :class="combinedClasses">
    <!-- Slot para o conteúdo formatado -->
    <slot />
  </div>
</template>
