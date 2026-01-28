<script setup lang="ts">
import type { OrderBookEntry } from '~/types/shared/OrderBook'
import { useTopYields } from '~/composables/insights/useTopYields'
import TopYieldsTable from '~/components/insights/TopYieldsTable.vue'

interface Props {
  orderBookData: OrderBookEntry[]
  loading?: boolean
}

const props = defineProps<Props>()

// Converter para ref para usar no composable
const orderBookDataRef = ref(props.orderBookData)

// Observar mudanças nos dados
watch(() => props.orderBookData, (newData) => {
  orderBookDataRef.value = newData
}, { immediate: true })

// Usar o composable para calcular os tops
const { topHighestSellYields, topLowestBuyYields } = useTopYields(orderBookDataRef)
</script>

<template>
  <!-- Grid com as duas tabelas -->
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <!-- Tabela: Maiores Yields de Venda (Oportunidades de Compra) -->
    <TopYieldsTable
      title="Títulos com a maior Yield na venda"
      subtitle="Melhores oportunidades de compra"
      :data="topHighestSellYields"
      :loading="loading"
      type="highest"
    />

    <!-- Tabela: Menores Yields de Compra (Oportunidades de Venda) -->
    <TopYieldsTable
      title="Títulos com a menor Yield na compra"
      subtitle="Melhores oportunidades de venda"
      :data="topLowestBuyYields"
      :loading="loading"
      type="lowest"
    />
  </div>
</template>
