<script setup lang="ts">
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useClientsStore } from '~/stores/clients'
import type { Client } from '~/types/shared/Client'

const emit = defineEmits<{
  clientCreated: []
  clientUpdated: []
}>()

const clientsStore = useClientsStore()
const { loading, error } = storeToRefs(clientsStore)
const toast = useToast()

const editMode = ref(false)
const editingClientId = ref<number | null>(null)
const clientName = ref('')
const clientEmail = ref('')
const clientPhone = ref('')
const clientNif = ref('')
const clientObservations = ref('')

function setEditMode(client: Client) {
  editMode.value = true
  editingClientId.value = client.id
  clientName.value = client.nome
  clientEmail.value = client.email || ''
  clientPhone.value = client.telefone || ''
  clientNif.value = client.documento || ''
  clientObservations.value = client.observacoes || ''
}

function cancelEdit() {
  editMode.value = false
  editingClientId.value = null
  clientName.value = ''
  clientEmail.value = ''
  clientPhone.value = ''
  clientNif.value = ''
  clientObservations.value = ''
}

defineExpose({ setEditMode })

async function handleSubmit() {
  if (!clientName.value) {
    toast.add({
      title: 'Campo obrigatório',
      description: 'Preencha o nome do cliente',
      color: 'error'
    })
    return
  }

  if (editMode.value && editingClientId.value) {
    // Modo edição
    const result = await clientsStore.updateClient(editingClientId.value, {
      nome: clientName.value,
      email: clientEmail.value || null,
      telefone: clientPhone.value || null,
      documento: clientNif.value || null,
      observacoes: clientObservations.value || null
    })

    if (result) {
      toast.add({
        title: 'Cliente atualizado!',
        description: 'Cliente atualizado com sucesso',
        color: 'success'
      })

      cancelEdit()
      emit('clientUpdated')
    } else if (error.value) {
      toast.add({
        title: 'Erro ao atualizar cliente',
        description: error.value,
        color: 'error'
      })
    }
  } else {
    // Modo criação
    const result = await clientsStore.createClient({
      nome: clientName.value,
      email: clientEmail.value || null,
      telefone: clientPhone.value || null,
      documento: clientNif.value || null,
      observacoes: clientObservations.value || null
    })

    if (result) {
      toast.add({
        title: 'Cliente criado!',
        description: 'Cliente adicionado com sucesso',
        color: 'success'
      })

      // Limpar formulário
      clientName.value = ''
      clientEmail.value = ''
      clientPhone.value = ''
      clientNif.value = ''
      clientObservations.value = ''

      emit('clientCreated')
    } else if (error.value) {
      toast.add({
        title: 'Erro ao criar cliente',
        description: error.value,
        color: 'error'
      })
    }
  }
}
</script>

<template>
  <div class="w-full">
    <h2 class="text-lg font-semibold text-default mb-6">
      {{ editMode ? 'Editar Cliente' : 'Novo Cliente' }}
    </h2>

    <UForm
      class="space-y-6"
      @submit.prevent="handleSubmit"
    >
      <UFormField
        label="Nome"
        name="name"
        required
      >
        <UInput
          v-model="clientName"
          placeholder="Nome completo do cliente"
          variant="subtle"
          class="w-full"
        />
      </UFormField>

      <UFormField
        label="Email"
        name="email"
        required
      >
        <UInput
          v-model="clientEmail"
          type="email"
          placeholder="email@exemplo.com"
          variant="subtle"
          class="w-full"
        />
      </UFormField>

      <UFormField
        label="Telefone"
        name="phone"
      >
        <UInput
          v-model="clientPhone"
          type="tel"
          placeholder="+258 84 123 4567"
          variant="subtle"
          class="w-full"
        />
      </UFormField>

      <UFormField
        label="NIF/BI"
        name="nif"
      >
        <UInput
          v-model="clientNif"
          placeholder="Número de identificação fiscal ou BI"
          variant="subtle"
          class="w-full"
        />
      </UFormField>

      <UFormField
        label="Observações"
        name="observations"
      >
        <UTextarea
          v-model="clientObservations"
          placeholder="Observações adicionais sobre o cliente"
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
          :label="editMode ? 'Atualizar Cliente' : 'Adicionar Cliente'"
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
