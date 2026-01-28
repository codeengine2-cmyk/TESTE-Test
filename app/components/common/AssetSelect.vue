<script setup lang="ts">
import type { AssetSelectOption } from '~/types/shared/Asset'

const props = defineProps<{
  modelValue?: AssetSelectOption
  placeholder?: string
  required?: boolean
  color?: 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info' | 'neutral'
  icon?: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ui?: any
}>()

const emit = defineEmits<{
  'update:modelValue': [value: AssetSelectOption | undefined]
}>()

const { searchAssets: searchAssetsAPI, getInitialAssets } = useAssets()
const assets = ref<AssetSelectOption[]>([])
const assetSearchTerm = ref('')
const assetsLoaded = ref(false)

// Adicionar o valor atual à lista se não estiver presente
watch(() => props.modelValue, (newValue) => {
  if (newValue) {
    // Verificar se o ativo já está na lista
    const exists = assets.value.find(a => a.id === newValue.id)

    if (!exists) {
      // Adicionar no início da lista
      assets.value = [newValue, ...assets.value]
    }
  }
}, { immediate: true, deep: true })

// Carregar ativos iniciais ao abrir o menu
const handleMenuOpen = async (isOpen: boolean) => {
  if (isOpen && !assetsLoaded.value && assets.value.length === 0) {
    assets.value = await getInitialAssets()
    assetsLoaded.value = true

    // Garantir que o valor atual está na lista
    if (props.modelValue && !assets.value.find(a => a.id === props.modelValue?.id)) {
      assets.value = [props.modelValue, ...assets.value]
    }
  }
}

// Watch para buscar quando o termo de busca muda
let searchTimeout: NodeJS.Timeout
watch(assetSearchTerm, (newTerm) => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(async () => {
    if (newTerm && newTerm.length >= 2) {
      assets.value = await searchAssetsAPI(newTerm)
    } else if (!newTerm && assetsLoaded.value) {
      // Se limpar a busca, volta aos iniciais
      assets.value = await getInitialAssets()
    }
  }, 300)
})

// Sincronizar com v-model
const internalValue = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})
</script>

<template>
  <UInputMenu
    v-model="internalValue"
    v-model:search-term="assetSearchTerm"
    :items="assets"
    ignore-filter
    open-on-focus
    :placeholder="placeholder || 'Digite o código do ativo...'"
    :trailing="false"
    :color="color"
    :icon="icon"
    :ui="{ leadingIcon: 'text-neutral-900 dark:text-neutral-100', ...ui }"
    class="w-full"
    @update:open="handleMenuOpen"
  />
</template>
