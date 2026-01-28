<script setup lang="ts">
import SegmentedNavigation from '~/components/common/SegmentedNavigation.vue'
import CategoryNavigation from '~/components/common/CategoryNavigation.vue'
import RealtimeDataSync from '~/components/common/RealtimeDataSync.vue'
import OrderBookTable from '~/components/insights/OrderBookTable.vue'
import OrderBookColumnFilters from '~/components/insights/OrderBookColumnFilters.vue'
import TopYieldsTable from '~/components/insights/TopYieldsTable.vue'
import MostTradedSection from '~/components/insights/MostTradedSection.vue'
import BiggestGainsSection from '~/components/insights/BiggestGainsSection.vue'
import BiggestLossesSection from '~/components/insights/BiggestLossesSection.vue'
import WatchlistTable from '~/components/insights/WatchlistTable.vue'
import type { OrderBookEntry } from '~/types/shared/OrderBook'
import { useTopYields } from '~/composables/insights/useTopYields'
import { useCategoryFilters } from '~/composables/insights/useCategoryFilters'

definePageMeta({
  layout: 'base-layout'
})

// Sistema de filtros de categoria
const { activeCategory, setActiveCategory } = useCategoryFilters()

// Estado da visualização ativa
const activeView = ref('top-yield-venda')

// Resetar para valores padrão sempre que a página for montada
onMounted(() => {
  // Sempre voltar para Obrigações - Top Yield Venda quando entrar na página
  setActiveCategory('obrigacoes')
  activeView.value = 'top-yield-venda'
  // Carregar dados do livro de ordens
  loadOrderBookData()
})

// Dados do livro de ordens para partilhar entre componentes
const { getOrderBook, loading } = useOrderBook()
const orderBookData = ref<OrderBookEntry[]>([])

// Carregar dados do livro de ordens
const loadOrderBookData = async (force = false) => {
  try {
    console.log('📥 insights.vue: Carregando dados do OrderBook, force:', force)
    orderBookData.value = await getOrderBook(force)
    console.log('📊 insights.vue: Dados carregados:', orderBookData.value.length, 'registos')
  } catch (error) {
    console.error('Erro ao carregar dados do livro de ordens:', error)
  }
}

// Callback para atualizações realtime
const handleOrderBookRealtimeUpdate = async () => {
  console.log('🔄 insights.vue: Atualização realtime detectada')
  await loadOrderBookData(true)
}

// Converter para ref para usar no composable dos Top Yields
const orderBookDataRef = ref(orderBookData.value)

// Observar mudanças nos dados
watch(orderBookData, (newData) => {
  orderBookDataRef.value = newData
}, { immediate: true })

// Usar o composable para calcular os tops (já com filtros de categoria aplicados)
const { topHighestSellYields, topLowestBuyYields } = useTopYields(orderBookDataRef)

// Referência para a tabela
const orderBookTable = useTemplateRef<InstanceType<typeof OrderBookTable>>('orderBookTable')

// Estado do drawer de filtros de colunas
const isFiltersOpen = ref(false)

// Função para abrir drawer de filtros
const openFilters = () => {
  // Remove o foco do botão antes de abrir o drawer
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur()
  }
  isFiltersOpen.value = true
}

// Atualizar colunas visíveis
const updateVisibleColumns = (columns: string[]) => {
  if (orderBookTable.value) {
    orderBookTable.value.visibleColumns = columns
  }
}

// Opções de categoria
const categoryOptions = [
  { value: 'obrigacoes', label: 'Obrigações' },
  { value: 'acoes', label: 'Ações' },
  { value: 'fundos', label: 'Fundos' },
  { value: 'watchlist', label: 'Watchlist', icon: 'i-lucide-eye' }
]

// Handler para mudança de categoria
const handleCategoryChange = (category: string) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setActiveCategory(category as any)
}

// Opções de visualização baseadas na categoria ativa
const viewOptions = computed(() => {
  if (activeCategory.value === 'obrigacoes') {
    // Para obrigações: todas as opções
    return [
      { value: 'top-yield-venda', label: 'Top Yield Venda' },
      { value: 'top-yield-compra', label: 'Top Yield Compra' },
      { value: 'order-book', label: 'Livro de Ordens' },
      { value: 'most-traded', label: '+ Negociados' },
      { value: 'biggest-gains', label: 'Maiores Ganhos' },
      { value: 'biggest-losses', label: 'Maiores Perdas' }
    ]
  } else if (activeCategory.value === 'watchlist') {
    // Para watchlist: apenas visualização da watchlist
    return [
      { value: 'watchlist-table', label: 'Minha Watchlist' }
    ]
  } else {
    // Para ações e fundos: apenas Livro de Ordens e Mercado
    return [
      { value: 'order-book', label: 'Livro de Ordens' },
      { value: 'most-traded', label: 'Mercado' }
    ]
  }
})

// Observar mudanças na categoria para ajustar a visualização ativa
watch(activeCategory, (newCategory) => {
  if (newCategory === 'obrigacoes') {
    // Para obrigações, se não há view ativa válida, definir yield como padrão
    if (!viewOptions.value.find(opt => opt.value === activeView.value)) {
      activeView.value = 'top-yield-venda'
    }
  } else if (newCategory === 'watchlist') {
    // Para watchlist, definir view padrão
    activeView.value = 'watchlist-table'
  } else {
    // Para ações e fundos, mudar para uma view válida (Livro de Ordens ou Mercado)
    if (!viewOptions.value.find(opt => opt.value === activeView.value)) {
      activeView.value = 'order-book' // Padrão para ações/fundos
    }
  }
})
</script>

<template>
  <div class="bg-default space-y-6">
    <!-- RealtimeDataSync sempre ativo para ouvir mudanças no livro de ordens -->
    <RealtimeDataSync
      table-name="ti_livro_ordens"
      :on-data-change="handleOrderBookRealtimeUpdate"
      :initial-load="true"
    />

    <div>
      <h1 class="text-2xl font-bold text-default">
        Insights
      </h1>
      <p class="text-sm text-muted mt-1">
        Menos ruído, mais clareza para investir melhor.
      </p>
    </div>

    <!-- Navegação de Categorias -->
    <ClientOnly>
      <CategoryNavigation
        :model-value="activeCategory"
        :options="categoryOptions"
        color="primary"
        @update:model-value="handleCategoryChange"
      />
    </ClientOnly>

    <!-- Botões de Navegação (esconder para watchlist) -->
    <ClientOnly>
      <SegmentedNavigation
        v-if="activeCategory !== 'watchlist'"
        v-model="activeView"
        :options="viewOptions"
      />
    </ClientOnly>

    <!-- Conteúdo baseado na visualização ativa -->
    <ClientOnly>
      <!-- Top Yield Venda (apenas para obrigações) -->
      <div v-if="activeView === 'top-yield-venda' && activeCategory === 'obrigacoes'">
        <TopYieldsTable
          :data="topHighestSellYields || []"
          :loading="loading"
          type="highest"
        />
      </div>

      <!-- Top Yield Compra (apenas para obrigações) -->
      <div v-else-if="activeView === 'top-yield-compra' && activeCategory === 'obrigacoes'">
        <TopYieldsTable
          :data="topLowestBuyYields || []"
          :loading="loading"
          type="lowest"
        />
      </div>

      <!-- Livro de Ordens -->
      <div v-else-if="activeView === 'order-book'">
        <OrderBookTable
          ref="orderBookTable"
          @open-filters="openFilters"
        />
      </div>

      <!-- Mais Negociados -->
      <div v-else-if="activeView === 'most-traded'">
        <MostTradedSection />
      </div>

      <!-- Maiores Ganhos -->
      <div v-else-if="activeView === 'biggest-gains'">
        <BiggestGainsSection />
      </div>

      <!-- Maiores Perdas -->
      <div v-else-if="activeView === 'biggest-losses'">
        <BiggestLossesSection />
      </div>

      <!-- Watchlist -->
      <div v-else-if="activeView === 'watchlist-table'">
        <WatchlistTable />
      </div>
    </ClientOnly>

    <!-- Drawer de Filtros (apenas para Livro de Ordens) -->
    <ClientOnly>
      <Teleport to="body">
        <UDrawer
          v-model:open="isFiltersOpen"
          title="Filtros de Colunas"
          description="Selecione as colunas que deseja visualizar na tabela"
          direction="right"
          :handle="false"
        >
          <template #content>
            <OrderBookColumnFilters
              v-if="orderBookTable?.visibleColumns"
              :visible-columns="orderBookTable.visibleColumns"
              @update:visible-columns="updateVisibleColumns"
              @close="isFiltersOpen = false"
            />
          </template>
        </UDrawer>
      </Teleport>
    </ClientOnly>
  </div>
</template>
