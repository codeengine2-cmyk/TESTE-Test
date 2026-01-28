<script setup lang="ts">
import BalanceSheet from '~/components/portfolio/BalanceSheet.vue'
import PortfolioSummaryUI from '~/components/portfolio/PortfolioSummaryUI.vue'

defineProps<{
  refreshKey?: number
}>()

defineEmits(['add-item', 'edit-balance'])
</script>

<template>
  <div class="w-full flex flex-col xl:flex-row justify-between items-stretch gap-6 mb-8 mt-4">
    <!-- Centro: Resumo do Portfólio (Cards) -->
    <div class="w-full flex-1 flex flex-col">
      <PortfolioSummaryUI class="h-full" />
    </div>

    <!-- Direita: Componente BalanceSheet -->
    <div class="w-full xl:w-auto xl:min-w-[320px] flex flex-col">
      <BalanceSheet
        class="h-full"
        :refresh-key="refreshKey"
        @add-item="$emit('add-item')"
        @edit-balance="$emit('edit-balance')"
      />
    </div>
  </div>
</template>
