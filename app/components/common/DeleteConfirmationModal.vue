<script setup lang="ts">
defineProps<{
  title?: string
  message?: string
  itemLabel?: string
  itemValue?: string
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
    :title="title || 'Confirmar Exclusão'"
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
              {{ message || 'Tem certeza que deseja excluir este item?' }}
            </p>
            <div
              v-if="itemLabel && itemValue"
              class="bg-elevated p-3 rounded-md"
            >
              <p class="text-xs text-muted mb-1">
                {{ itemLabel }}
              </p>
              <p class="text-sm font-semibold text-default">
                {{ itemValue }}
              </p>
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
