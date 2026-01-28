<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useClientsStore } from '~/stores/clients'
import type { Client } from '~/types/shared/Client'
import DeleteClientModal from './DeleteClientModal.vue'

const emit = defineEmits<{
  edit: [client: Client]
  delete: [clientId: number]
}>()

const clientsStore = useClientsStore()
const { clients, loading } = storeToRefs(clientsStore)

const showDeleteModal = ref(false)
const clientToDelete = ref<Client | null>(null)

onMounted(async () => {
  await clientsStore.fetchClients()
})

function handleEdit(client: Client) {
  emit('edit', client)
}

function handleDelete(client: Client) {
  clientToDelete.value = client
  showDeleteModal.value = true
}

function confirmDelete() {
  if (clientToDelete.value) {
    emit('delete', clientToDelete.value.id)
    clientToDelete.value = null
  }
}
</script>

<template>
  <div class="w-full">
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-lg font-semibold text-default">
        Clientes
      </h2>
      <UBadge
        v-if="clients.length > 0"
        color="primary"
        variant="subtle"
      >
        {{ clients.length }} {{ clients.length === 1 ? 'cliente' : 'clientes' }}
      </UBadge>
    </div>

    <!-- Loading State -->
    <div
      v-if="loading"
      class="flex items-center justify-center py-12"
    >
      <UIcon
        name="i-lucide-loader-2"
        class="size-6 animate-spin text-muted"
      />
    </div>

    <!-- Empty State -->
    <div
      v-else-if="clients.length === 0"
      class="text-center py-12"
    >
      <div class="inline-flex items-center justify-center size-16 rounded-full bg-primary/10 mb-4">
        <UIcon
          name="i-lucide-users"
          class="size-8 text-primary"
        />
      </div>
      <h3 class="text-base font-semibold text-default mb-2">
        Nenhum cliente cadastrado
      </h3>
      <p class="text-sm text-muted max-w-sm mx-auto mb-4">
        Comece a adicionar seus clientes para gerenciar suas carteiras de investimento de forma eficiente.
      </p>
      <div class="flex items-center justify-center gap-2 text-xs text-muted">
        <UIcon
          name="i-lucide-arrow-left"
          class="size-4"
        />
        <span>Use o formulário ao lado para adicionar seu primeiro cliente</span>
      </div>
    </div>

    <!-- Clients List -->
    <div
      v-else
      class="space-y-3"
    >
      <UCard
        v-for="client in clients"
        :key="client.id"
        class="hover:bg-muted/5 transition-colors"
      >
        <div class="flex items-start justify-between">
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 mb-2">
              <h3 class="text-sm font-semibold text-default truncate">
                {{ client.nome }}
              </h3>
            </div>

            <div class="space-y-1">
              <div
                v-if="client.email"
                class="flex items-center gap-2 text-xs text-muted"
              >
                <UIcon
                  name="i-lucide-mail"
                  class="size-3 flex-shrink-0"
                />
                <span class="truncate">{{ client.email }}</span>
              </div>

              <div
                v-if="client.telefone"
                class="flex items-center gap-2 text-xs text-muted"
              >
                <UIcon
                  name="i-lucide-phone"
                  class="size-3 flex-shrink-0"
                />
                <span>{{ client.telefone }}</span>
              </div>

              <div
                v-if="client.documento"
                class="flex items-center gap-2 text-xs text-muted"
              >
                <UIcon
                  name="i-lucide-file-text"
                  class="size-3 flex-shrink-0"
                />
                <span>{{ client.documento }}</span>
              </div>

              <div
                v-if="client.observacoes"
                class="flex items-center gap-2 text-xs text-muted mt-2"
              >
                <UIcon
                  name="i-lucide-message-square"
                  class="size-3 flex-shrink-0"
                />
                <span class="line-clamp-2">{{ client.observacoes }}</span>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-1 ml-4">
            <UButton
              icon="i-lucide-pencil"
              size="xs"
              color="neutral"
              variant="ghost"
              @click="handleEdit(client)"
            />
            <UButton
              icon="i-lucide-trash-2"
              size="xs"
              color="error"
              variant="ghost"
              @click="handleDelete(client)"
            />
          </div>
        </div>
      </UCard>
    </div>

    <!-- Delete Confirmation Modal -->
    <DeleteClientModal
      v-model:open="showDeleteModal"
      :client="clientToDelete"
      @confirm="confirmDelete"
    />
  </div>
</template>
