<script setup lang="ts">
import type { TransactionDetail, TransactionWithRelations } from '~/types/shared/Transaction'
import TransactionsTable from '~/components/transactions/TransactionsTable.vue'
import TransactionForm from '~/components/transactions/TransactionForm.vue'
import TransactionsColumnFilters from '~/components/transactions/TransactionsColumnFilters.vue'

definePageMeta({
  layout: 'base-layout'
})

const isDrawerOpen = ref(false)
const isFiltersOpen = ref(false)
const tableRef = ref()
const selectedTransaction = ref<TransactionWithRelations | undefined>(undefined)

// Abrir drawer para nova transação
const openNewTransaction = () => {
  selectedTransaction.value = undefined
  isDrawerOpen.value = true
}

// Abrir drawer para editar transação
const openEditTransaction = (transaction: TransactionDetail) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  selectedTransaction.value = transaction as any as TransactionWithRelations
  isDrawerOpen.value = true
}

// Handler para quando a transação for salva
const handleTransactionSaved = async () => {
  isDrawerOpen.value = false
  selectedTransaction.value = undefined
  // Recarrega a tabela
  await tableRef.value?.refresh()
}

// Handler para fechar drawer
const handleCancel = () => {
  isDrawerOpen.value = false
  selectedTransaction.value = undefined
}

// Abrir drawer de filtros
const openFilters = () => {
  // Remove o foco do botão antes de abrir o drawer
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur()
  }
  isFiltersOpen.value = true
}

// Atualizar colunas visíveis
const updateVisibleColumns = (columns: string[]) => {
  if (tableRef.value) {
    tableRef.value.visibleColumns = columns
  }
}
</script>

<template>
  <div class="bg-default">
    <h1 class="text-2xl font-bold text-default mb-8">
      Transações
    </h1>

    <!-- Tabela de Transações -->
    <!-- Tabela de Transações -->
    <ClientOnly>
      <TransactionsTable
        ref="tableRef"
        @new-transaction="openNewTransaction"
        @edit-transaction="openEditTransaction"
        @open-filters="openFilters"
      />
    </ClientOnly>

    <!-- Drawer com Formulário -->
    <UDrawer
      v-model:open="isDrawerOpen"
      :title="selectedTransaction ? 'Editar Transação' : 'Nova Transação'"
      direction="right"
      :ui="{ content: 'w-full max-w-md' }"
      description="Formulário para criar ou editar uma transação"
    >
      <template #body>
        <TransactionForm
          :transaction="selectedTransaction"
          @saved="handleTransactionSaved"
          @cancel="handleCancel"
        />
      </template>
    </UDrawer>

    <!-- Drawer de Filtros -->
    <Teleport to="body">
      <UDrawer
        v-model:open="isFiltersOpen"
        title="Filtros de Colunas"
        description="Selecione as colunas que deseja visualizar na tabela"
        direction="right"
        :handle="false"
      >
        <template #content>
          <TransactionsColumnFilters
            v-if="tableRef?.visibleColumns"
            :visible-columns="tableRef.visibleColumns"
            @update:visible-columns="updateVisibleColumns"
            @close="isFiltersOpen = false"
          />
        </template>
      </UDrawer>
    </Teleport>
  </div>
</template>
