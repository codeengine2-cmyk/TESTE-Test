<script setup lang="ts">
import BalanceSheet from '~/components/portfolio/BalanceSheet.vue'
import PortfolioSummaryUI from '~/components/portfolio/PortfolioSummaryUI.vue'

withDefaults(defineProps<{
  refreshKey?: number
  showSummary?: boolean
  showBalance?: boolean
}>(), {
  showSummary: true,
  showBalance: true
})

defineEmits(['add-item', 'edit-balance'])
</script>

<template>
  <div class="w-full flex flex-col xl:flex-row justify-between items-stretch gap-6 mb-8 mt-4">
    <!-- Centro: Resumo do Portfólio (Cards) -->
    <div
      v-if="showSummary"
      class="w-full flex-1 flex flex-col"
    >
      <PortfolioSummaryUI class="h-full" />
    </div>

    <!-- Direita: Componente BalanceSheet -->
    <div
      v-if="showBalance"
      class="w-full xl:w-auto xl:min-w-[320px] flex flex-col"
    >
      <BalanceSheet
        class="h-full"
        :refresh-key="refreshKey"
        @add-item="$emit('add-item')"
        @edit-balance="$emit('edit-balance')"
      />
    </div>
  </div>
</template>
