<script setup lang="ts">
import { useClientsStore } from '~/stores/clients'
import { storeToRefs } from 'pinia'

interface ClientSelectOption {
  id: number
  label: string
  nome: string
  email: string | null
}

const props = defineProps<{
  modelValue?: number // ID do cliente
  placeholder?: string
  required?: boolean
  disabled?: boolean
  showMyTransactions?: boolean // Mostrar opção "Minhas Transações"
  customLabel?: string // Label customizado para a opção "Minhas..." (padrão: "Minhas Transações")
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info' | 'neutral'
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const clientsStore = useClientsStore()
const { clients, loading } = storeToRefs(clientsStore)

// Estado do menu (aberto/fechado)
const isOpen = ref(false)

// Termo de busca local
const searchTerm = ref('')
const clientsLoaded = ref(false)

// Transformar clientes em opções
const clientOptions = computed<ClientSelectOption[]>(() => {
  const options = clients.value.map(client => ({
    id: client.id,
    label: client.nome,
    nome: client.nome,
    email: client.email
  }))

  // Adicionar opção "Minhas Transações" ou label customizado no topo se solicitado
  if (props.showMyTransactions) {
    const label = props.customLabel || 'Minhas Transações'
    options.unshift({
      id: -1, // ID especial para opção "Minhas..."
      label: label,
      nome: label,
      email: null
    })
  }

  return options
})

// Filtrar clientes baseado no termo de busca
const filteredClients = computed<ClientSelectOption[]>(() => {
  if (!searchTerm.value) return clientOptions.value

  const term = searchTerm.value.toLowerCase()
  return clientOptions.value.filter(client =>
    client.nome.toLowerCase().includes(term)
    || client.email?.toLowerCase().includes(term)
  )
})

// Carregar clientes ao abrir o menu
const handleMenuOpen = async (open: boolean) => {
  isOpen.value = open
  if (open && !clientsLoaded.value) {
    await clientsStore.fetchClients()
    clientsLoaded.value = true
  }
}

// Carregar clientes automaticamente se houver modelValue (modo edição)
watch(() => props.modelValue, async (newValue) => {
  if (newValue && !clientsLoaded.value) {
    await clientsStore.fetchClients()
    clientsLoaded.value = true
  }
}, { immediate: true })

// Sincronizar com v-model - converter entre ID e objeto
const internalValue = computed({
  get: () => {
    if (!props.modelValue) return undefined
    return clientOptions.value.find(c => c.id === props.modelValue)
  },
  set: (value: ClientSelectOption | undefined) => {
    emit('update:modelValue', value?.id)
    // Fechar o menu ao selecionar
    isOpen.value = false
    // Limpar o termo de busca
    searchTerm.value = ''
  }
})

// Função para limpar seleção
const clearSelection = (e: Event) => {
  e.stopPropagation()
  e.preventDefault()
  emit('update:modelValue', undefined)
  searchTerm.value = ''
}
</script>

<template>
  <UInputMenu
    id="client-select"
    v-model="internalValue"
    v-model:search-term="searchTerm"
    v-model:open="isOpen"
    name="client-select"
    :items="filteredClients"
    :loading="loading"
    :placeholder="placeholder || 'Digite o nome do cliente...'"
    :disabled="disabled"
    :color="color"
    open-on-focus
    ignore-filter
    class="w-full"
    @update:open="handleMenuOpen"
  >
    <template #trailing>
      <UButton
        v-if="internalValue && !required && !disabled"
        color="neutral"
        variant="link"
        icon="i-lucide-x"
        :padded="false"
        class="hover:text-gray-700 dark:hover:text-gray-200"
        @click="clearSelection"
      />
    </template>
  </UInputMenu>
</template>
