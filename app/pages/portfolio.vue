<script setup lang="ts">
import { storeToRefs } from 'pinia'
import RealTimePortfolioTable from '~/components/portfolio/RealTimePortfolioTable.vue'
import PortfolioOverview from '~/components/portfolio/PortfolioOverview.vue'
import PortfolioColumnFilters from '~/components/portfolio/PortfolioColumnFilters.vue'
import PortfolioControls from '~/components/portfolio/PortfolioControls.vue'
import PortfolioAssetLiabilityForm from '~/components/portfolio/AssetLiabilityForm.vue'
import PortfolioAssetLiabilityList from '~/components/portfolio/AssetLiabilityList.vue'
import PortfolioPerformanceChart from '~/components/portfolio/PortfolioPerformanceChart.vue'
import { useUserProfileStore } from '~/stores/userProfile'
import { usePortfolioStore } from '~/stores/portfolio'
import { usePortfolioExport } from '~/composables/portfolio/usePortfolioExport'

definePageMeta({
  layout: 'base-layout'
})

// Obter nome do usuário
const userProfileStore = useUserProfileStore()
const { userName, isGestor } = storeToRefs(userProfileStore)

// Store de Portfólio para controle de cliente
const portfolioStore = usePortfolioStore()
const { selectedClientId } = storeToRefs(portfolioStore)
const { setSelectedClient } = portfolioStore

// Export composable
const { exportPortfolio } = usePortfolioExport()

// Controle do drawer de filtros
const isFiltersOpen = ref(false)

// Controle do modal de ativos
const isAddAssetModalOpen = ref(false)
const isEditBalanceModalOpen = ref(false)
const refreshKey = ref(0)

type TopLayoutMode = 'grafico_resumo' | 'grafico_balanco' | 'resumo' | 'balanco'
const topLayoutMode = ref<TopLayoutMode>('grafico_resumo')

const topLayoutItems = [
  [
    { label: 'Mostrar apenas Resumo', onSelect: () => { topLayoutMode.value = 'resumo' } },
    { label: 'Mostrar apenas Balanço', onSelect: () => { topLayoutMode.value = 'balanco' } },
    { label: 'Mostrar gráfico + Resumo', onSelect: () => { topLayoutMode.value = 'grafico_resumo' } },
    { label: 'Mostrar gráfico + Balanço', onSelect: () => { topLayoutMode.value = 'grafico_balanco' } }
  ]
]

const showChart = computed(() => topLayoutMode.value === 'grafico_resumo' || topLayoutMode.value === 'grafico_balanco')
const showSummary = computed(() => topLayoutMode.value === 'grafico_resumo' || topLayoutMode.value === 'resumo')
const showBalance = computed(() => topLayoutMode.value === 'grafico_balanco' || topLayoutMode.value === 'balanco')

// Referência para a  tabela
const portfolioTable = ref()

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
  if (portfolioTable.value?.visibleColumns) {
    portfolioTable.value.visibleColumns = columns
  }
}

// Handler para exportar dados
const handleExport = () => {
  // Exportar usando as colunas visíveis da tabela, se disponíveis
  const visibleColumns = portfolioTable.value?.visibleColumns
  exportPortfolio(visibleColumns)
}

// Handler para sucesso no cadastro de ativo
const handleAssetSuccess = () => {
  // Fechar modal
  isAddAssetModalOpen.value = false
  // Atualizar contadores para forçar reload do BalanceSheet
  refreshKey.value++
}
</script>

<template>
  <div>
    <div class="mb-6">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-default">
            Portfolio
          </h1>
          <p class="text-sm text-muted mt-1">
            Acompanhe o desempenho dos seus investimentos em tempo real
          </p>
        </div>
        <!-- Envolvido em ClientOnly para evitar mismatch de hidratação -->
        <ClientOnly>
          <p
            v-if="userName"
            class="text-xl sm:text-2xl text-default whitespace-nowrap"
          >
            <span class="font-bold">Olá,</span> <span class="font-medium">{{ userName }}</span>
          </p>
        </ClientOnly>
      </div>
    </div>

    <PortfolioControls
      :is-gestor="isGestor"
      :selected-client-id="selectedClientId ?? undefined"
      @update:selected-client-id="setSelectedClient($event ?? null)"
      @export="handleExport"
    />

    <div class="flex justify-end mb-3">
      <UDropdownMenu
        :items="topLayoutItems"
        :content="{ align: 'end' }"
      >
        <UButton
          label="Personalizar"
          color="neutral"
          variant="outline"
          size="sm"
        />
      </UDropdownMenu>
    </div>

    <PortfolioPerformanceChart v-if="showChart" />

    <PortfolioOverview
      :refresh-key="refreshKey"
      :show-summary="showSummary"
      :show-balance="showBalance"
      @add-item="isAddAssetModalOpen = true"
      @edit-balance="isEditBalanceModalOpen = true"
    />

    <RealTimePortfolioTable
      ref="portfolioTable"
      @open-filters="openFilters"
    />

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
          <PortfolioColumnFilters
            v-if="portfolioTable?.visibleColumns"
            :visible-columns="portfolioTable.visibleColumns"
            @update:visible-columns="updateVisibleColumns"
            @close="isFiltersOpen = false"
          />
        </template>
      </UDrawer>
    </Teleport>

    <!-- Modal Registar Item -->
    <UModal
      v-model:open="isAddAssetModalOpen"
      title="Registar Item"
      description="Registe um novo ativo ou passivo"
      :close="{ color: 'neutral', variant: 'ghost' }"
      :ui="{ content: 'w-auto min-w-80 max-w-fit' }"
    >
      <template #body>
        <PortfolioAssetLiabilityForm
          @success="handleAssetSuccess"
          @cancel="isAddAssetModalOpen = false"
        />
      </template>
    </UModal>

    <!-- Modal Editar Balanço -->
    <UModal
      v-model:open="isEditBalanceModalOpen"
      title="Editar Balanço"
      description="Lista de ativos e passivos para edição"
      :close="{ color: 'neutral', variant: 'ghost' }"
      :ui="{ content: 'max-w-md' }"
    >
      <template #body>
        <PortfolioAssetLiabilityList
          :refresh-key="refreshKey"
          @updated="refreshKey++"
        />
      </template>
    </UModal>
  </div>
</template>
