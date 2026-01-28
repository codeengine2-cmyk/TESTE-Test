<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useBrokersStore } from '~/stores/brokers'
import { useUserProfileStore } from '~/stores/userProfile'
import { useCustodyAccounts } from '~/composables/settings/useCustodyAccounts'
import ClientSelect from './ClientSelect.vue'
import type { CustodyAccount } from '~/types/shared/CustodyAccount'

const emit = defineEmits<{
  accountCreated: []
  accountUpdated: []
}>()

const brokersStore = useBrokersStore()
const userProfileStore = useUserProfileStore()
const { createAccount, updateAccount, loading, error } = useCustodyAccounts()
const toast = useToast()

const editMode = ref(false)
const editingAccountId = ref<number | null>(null)
const selectedBroker = ref()
const selectedClient = ref<number>() // Agora é um número (ID)
const accountNumber = ref('')
const accountDescription = ref('')
const selectedTab = ref('0') // Default: '0' = Para Cliente

// Verificar se o usuário é gestor
const isGestor = computed(() => userProfileStore.isGestor)

// Tabs para gestores
const accountTypeTabs = [
  { value: '0', label: 'Para Cliente', icon: 'i-lucide-users' },
  { value: '1', label: 'Minha Conta', icon: 'i-lucide-user' }
]

// Mostrar campo de cliente apenas se for "Para Cliente" (tab value '0')
const showClientField = computed(() => {
  const result = isGestor.value && selectedTab.value === '0'

  return result
})

// Mostrar tabs apenas em modo criação (não em edição)
const showTabs = computed(() => isGestor.value && !editMode.value)

onMounted(() => {
  brokersStore.fetchBrokers()
})

function setEditMode(account: CustodyAccount) {
  editMode.value = true
  editingAccountId.value = account.id
  selectedBroker.value = account.correctora_id
  accountNumber.value = account.conta
  accountDescription.value = account.descricao || ''

  // Carregar cliente se existir
  if (account.cliente_id) {
    selectedClient.value = account.cliente_id
    selectedTab.value = '0' // Tab "Para Cliente"
  } else {
    selectedClient.value = undefined
    selectedTab.value = '1' // Tab "Minha Conta"
  }
}

function cancelEdit() {
  editMode.value = false
  editingAccountId.value = null
  selectedBroker.value = undefined
  selectedClient.value = undefined
  accountNumber.value = ''
  accountDescription.value = ''
  selectedTab.value = '0'
}

// Limpar cliente quando mudar para "Minha Conta" (tab value '1')
watch(selectedTab, (newTab, _oldTab) => {
  if (newTab === '1') {
    selectedClient.value = undefined
  }
})

defineExpose({ setEditMode })

async function handleSubmit() {
  if (!selectedBroker.value || !accountNumber.value) {
    toast.add({
      title: 'Campos obrigatórios',
      description: 'Preencha a corretora e o número da conta',
      color: 'error'
    })
    return
  }

  // Validar cliente obrigatório quando for "Para Cliente"
  if (showClientField.value && !selectedClient.value) {
    toast.add({
      title: 'Cliente obrigatório',
      description: 'Selecione um cliente para criar a conta',
      color: 'error'
    })
    return
  }

  if (editMode.value && editingAccountId.value) {
    // Modo edição
    const result = await updateAccount(editingAccountId.value, {
      correctora_id: selectedBroker.value,
      conta: accountNumber.value,
      descricao: accountDescription.value || null,
      cliente_id: selectedClient.value || null
    })

    if (result) {
      toast.add({
        title: 'Conta atualizada!',
        description: 'Conta de custódia atualizada com sucesso',
        color: 'success'
      })

      cancelEdit()
      emit('accountUpdated')
    } else if (error.value) {
      toast.add({
        title: 'Erro ao atualizar conta',
        description: error.value,
        color: 'error'
      })
    }
  } else {
    // Modo criação

    const result = await createAccount({
      correctora_id: selectedBroker.value,
      conta: accountNumber.value,
      descricao: accountDescription.value || null,
      cliente_id: selectedClient.value || null
    })

    if (result) {
      toast.add({
        title: 'Conta criada!',
        description: 'Conta de custódia adicionada com sucesso',
        color: 'success'
      })

      // Limpar formulário
      selectedBroker.value = undefined
      selectedClient.value = undefined
      accountNumber.value = ''
      accountDescription.value = ''
      selectedTab.value = '0'

      emit('accountCreated')
    } else if (error.value) {
      toast.add({
        title: 'Erro ao criar conta',
        description: error.value,
        color: 'error'
      })
    }
  }
}
</script>

<template>
  <div class="w-full">
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-lg font-semibold text-default">
        {{ editMode ? 'Editar Conta de Custódia' : 'Nova Conta de Custódia' }}
      </h2>
      <UBadge
        v-if="editMode"
        :label="selectedTab === '0' ? 'Conta de Cliente' : 'Minha Conta'"
        :color="selectedTab === '0' ? 'primary' : 'neutral'"
        size="md"
      />
    </div>

    <!-- Tabs para Gestores (apenas em modo criação) -->
    <UTabs
      v-if="showTabs"
      v-model="selectedTab"
      :items="accountTypeTabs"
      default-value="0"
      :content="false"
      class="mb-6"
    />

    <UForm
      class="space-y-6"
      @submit.prevent="handleSubmit"
    >
      <UFormField
        v-if="showClientField"
        label="Cliente"
        name="client"
        required
      >
        <ClientSelect
          v-model="selectedClient"
          placeholder="Selecione um cliente"
          :disabled="editMode"
        />
      </UFormField>

      <UFormField
        label="Corretora"
        name="broker"
        required
      >
        <USelectMenu
          v-model="selectedBroker"
          :items="brokersStore.brokersForSelect"
          :loading="brokersStore.loading"
          placeholder="Selecione uma corretora"
          value-key="value"
          variant="subtle"
          class="w-full"
        />
      </UFormField>

      <UFormField
        label="Número da Conta"
        name="accountNumber"
        required
      >
        <UInput
          v-model="accountNumber"
          placeholder="Ex: 12345-6"
          variant="subtle"
          class="w-full"
        />
      </UFormField>

      <UFormField
        label="Descrição"
        name="description"
      >
        <UTextarea
          v-model="accountDescription"
          placeholder="Descrição opcional da conta"
          :rows="3"
          variant="subtle"
          class="w-full"
        />
      </UFormField>

      <div class="pt-4 flex gap-3">
        <UButton
          type="submit"
          size="md"
          :icon="editMode ? 'i-lucide-check' : 'i-lucide-plus'"
          :label="editMode ? 'Atualizar Conta' : 'Adicionar Conta'"
          :loading="loading"
          :disabled="loading"
        />
        <UButton
          v-if="editMode"
          type="button"
          size="md"
          color="neutral"
          variant="ghost"
          icon="i-lucide-x"
          label="Cancelar"
          @click="cancelEdit"
        />
      </div>
    </UForm>
  </div>
</template>
