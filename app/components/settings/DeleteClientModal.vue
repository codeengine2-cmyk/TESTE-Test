<script setup lang="ts">
import type { Client } from '~/types/shared/Client'

defineProps<{
  client: Client | null
}>()

const open = defineModel<boolean>('open', { default: false })

const emit = defineEmits<{
  confirm: []
}>()

function handleConfirm() {
  emit('confirm')
  open.value = false
}

function handleCancel() {
  open.value = false
}
</script>

<template>
  <UModal
    v-model:open="open"
    title="Confirmar Exclusão"
    description="Esta ação não pode ser desfeita"
    :ui="{ footer: 'justify-end' }"
  >
    <template #body>
      <div class="space-y-4">
        <div class="flex items-start gap-3">
          <UIcon
            name="i-lucide-alert-triangle"
            class="size-5 text-error flex-shrink-0 mt-0.5"
          />
          <div class="space-y-2">
            <p class="text-sm text-default">
              Tem certeza que deseja excluir este cliente?
            </p>
            <div
              v-if="client"
              class="bg-elevated p-3 rounded-md space-y-2"
            >
              <div>
                <p class="text-xs text-muted mb-1">
                  Nome do Cliente
                </p>
                <p class="text-sm font-semibold text-default">
                  {{ client.nome }}
                </p>
              </div>
              <div v-if="client.email">
                <p class="text-xs text-muted mb-1">
                  Email
                </p>
                <p class="text-sm text-default">
                  {{ client.email }}
                </p>
              </div>
            </div>
            <p class="text-xs text-error">
              Esta ação não pode ser desfeita.
            </p>
          </div>
        </div>
      </div>
    </template>

    <template #footer>
      <UButton
        label="Cancelar"
        color="neutral"
        variant="outline"
        @click="handleCancel"
      />
      <UButton
        label="Excluir"
        color="error"
        icon="i-lucide-trash-2"
        @click="handleConfirm"
      />
    </template>
  </UModal>
</template>
