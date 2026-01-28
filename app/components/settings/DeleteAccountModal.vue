<script setup lang="ts">
import type { CustodyAccount } from '~/types/shared/CustodyAccount'
import DeleteConfirmationModal from '~/components/common/DeleteConfirmationModal.vue'

defineProps<{
  account: CustodyAccount | null
}>()

const open = defineModel<boolean>('open', { default: false })

const emit = defineEmits<{
  confirm: []
}>()

function handleConfirm() {
  emit('confirm')
}
</script>

<template>
  <DeleteConfirmationModal
    v-model:open="open"
    title="Confirmar Exclusão"
    message="Tem certeza que deseja excluir esta conta de custódia?"
    :item-label="account ? 'Número da Conta' : undefined"
    :item-value="account?.conta"
    @confirm="handleConfirm"
  />
</template>
