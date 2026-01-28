<template>
  <div class="flex items-center justify-between gap-2 px-2 sm:px-4 py-3 border-t border-gray-200 dark:border-gray-800">
    <!-- Seletor de linhas por página -->
    <div class="flex items-center gap-1 sm:gap-2">
      <span class="hidden sm:inline text-sm text-gray-600 dark:text-gray-400">
        Linhas:
      </span>
      <USelect
        id="page-size-selector"
        name="page-size-selector"
        :model-value="table?.tableApi?.getState().pagination.pageSize"
        :items="selectOptions"
        value-key="value"
        label-key="label"
        size="xs"
        class="w-16 sm:w-20"
        @update:model-value="(size) => table?.tableApi?.setPageSize(size)"
      />
    </div>

    <!-- Paginação -->
    <UPagination
      :page="(table?.tableApi?.getState().pagination.pageIndex || 0) + 1"
      :total="totalItems"
      :items-per-page="table?.tableApi?.getState().pagination.pageSize"
      :max="1"
      :show-edges="false"
      size="xs"
      class="sm:hidden"
      @update:page="(p) => table?.tableApi?.setPageIndex(p - 1)"
    />

    <UPagination
      :page="(table?.tableApi?.getState().pagination.pageIndex || 0) + 1"
      :total="totalItems"
      :items-per-page="table?.tableApi?.getState().pagination.pageSize"
      :max="5"
      :show-edges="false"
      size="sm"
      class="hidden sm:flex"
      @update:page="(p) => table?.tableApi?.setPageIndex(p - 1)"
    />

    <!-- Info de registros (apenas desktop) -->
    <div class="hidden sm:block text-sm text-gray-600 dark:text-gray-400">
      {{ startItem }}-{{ endItem }} de {{ totalItems }}
    </div>
  </div>
</template>

<script setup lang="ts">
interface TableRef {
  tableApi?: {
    getState: () => { pagination: { pageIndex: number, pageSize: number } }
    setPageSize: (size: number) => void
    setPageIndex: (index: number) => void
  }
}

defineProps<{
  table: TableRef | null
  totalItems: number
  selectOptions: { label: string, value: number }[]
  startItem: number
  endItem: number
}>()
</script>
