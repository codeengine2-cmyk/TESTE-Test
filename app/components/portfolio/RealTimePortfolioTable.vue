<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { getPaginationRowModel, getGroupedRowModel, type ColumnSort } from '@tanstack/vue-table'
import PortfolioHeader from '~/components/portfolio/PortfolioHeader.vue'
import TableColumnHeader from '~/components/common/TableColumnHeader.vue'

import TablePaginationControls from '~/components/common/TablePaginationControls.vue'
import { usePortfolioColumns } from '~/composables/portfolio/usePortfolioColumns'
import { useFormatters } from '~/composables/useFormatters'
import { useTablePagination } from '~/composables/useTablePagination'
import { usePortfolioStore } from '~/stores/portfolio'
import { useUserProfileStore } from '~/stores/userProfile'

defineEmits<{
  'open-filters': []
}>()

const portfolioStore = usePortfolioStore()
const userProfileStore = useUserProfileStore()
const { displayPortfolio, loading, filteredAggregatedPortfolio } = storeToRefs(portfolioStore)

// Referência para a tabela para acessar a API do TanStack Table
const table = useTemplateRef('table')
const { fetchPortfolio, stopRealTimeUpdates } = portfolioStore
const { formatDate } = useFormatters()
const { isGestor, userName } = storeToRefs(userProfileStore)

// Carregar dados quando o componente for montado
onMounted(() => {
  fetchPortfolio()
})

onUnmounted(() => {
  stopRealTimeUpdates()
})

const viewMode = ref<'client_account' | 'account' | 'aggregated'>('aggregated')

// Passar userProfile reativo para o composable
const userProfile = reactive({
  isGestor: isGestor,
  userName: userName
})

const { columns: allColumns, columnPinning, getRowIndentation, getGroupLabel, getGroupSubLabel } = usePortfolioColumns(viewMode, userProfile)

// Colunas visíveis (filtros)
const visibleColumns = ref<string[]>([
  'asset_info',
  'tipo_ativo',
  'dias_corridos',
  'alocacao_pct',
  'quantidade',
  'preco_medio',
  'ultima_cotacao',
  'moeda_codigo',
  'valor_investido',
  'vm_atual',
  'variacao_vm',
  'mais_menos_valias',
  'vm_liquido',
  'valias_liquidas',
  'juros_recebidos',
  'dividendos_recebidos'
])

// Colunas que são usadas para agrupamento e devem sempre existir na tabela
const groupingColumns = ['cliente_nome', 'correctora', 'conta_custodia_id', 'conta_custodia']

// Filtrar colunas baseado na visibilidade
const columns = computed(() => {
  return allColumns.value.filter((col) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const colId = (col as any).accessorKey || (col as any).id
    // Incluir se estiver nos visíveis OU se for uma coluna de agrupamento
    return visibleColumns.value.includes(colId) || groupingColumns.includes(colId)
  })
})

const sorting = ref<ColumnSort[]>([{
  id: 'tipo_ativo',
  desc: false
}])

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const getHeaderSlotName = (col: any) => {
  const key = col.accessorKey || col.id
  return `${key}-header`
}

// Dados da tabela baseados no modo de visualização
const tableData = computed(() => {
  if (viewMode.value === 'aggregated') {
    return filteredAggregatedPortfolio.value
  }
  return displayPortfolio.value
})

// Configuração de agrupamento
const grouping = computed(() => {
  if (viewMode.value === 'client_account') {
    return ['cliente_nome', 'correctora', 'conta_custodia_id'] // 4 níveis
  }
  if (viewMode.value === 'account') {
    return ['correctora', 'conta_custodia_id'] // 3 níveis
  }
  return []
})

const groupingOptions = {
  getGroupedRowModel: getGroupedRowModel(),
  groupedColumnMode: 'remove' as const
}

// Paginação
const {
  pagination,
  expanded,
  totalItems,
  startItem,
  endItem,
  pageSizeSelectOptions
} = useTablePagination(table, tableData, grouping, 5, [5, 10, 25, 50, 75, 100])

// Expor visibleColumns para o componente pai
defineExpose({
  visibleColumns
})
</script>

<template>
  <div class="w-full">
    <!-- Container com header, tabela e paginação -->
    <div class="border border-neutral-200 dark:border-neutral-800 rounded-md overflow-hidden">
      <!-- Header da Tabela -->
      <div class="p-4 bg-white dark:bg-neutral-900">
        <PortfolioHeader
          :loading="loading"
          :view-mode="viewMode"
          :is-gestor="isGestor"
          @update:view-mode="viewMode = $event"
          @refresh="fetchPortfolio(true)"
          @settings="$emit('open-filters')"
        />
      </div>

      <!-- Tabela com scroll -->
      <UTable
        ref="table"
        v-model:sorting="sorting"
        v-model:expanded="expanded"
        v-model:pagination="pagination"
        :data="tableData"
        :columns="columns"
        :column-pinning="columnPinning"
        :loading="loading && tableData.length === 0"
        :grouping="grouping"
        :grouping-options="groupingOptions"
        :pagination-options="{
          getPaginationRowModel: getPaginationRowModel(),
          autoResetPageIndex: false
        }"
        :ui="{
          root: 'max-h-[calc(100vh-350px)] overflow-y-auto min-w-full text-[10px] sm:text-xs',
          thead: 'sticky top-0 z-10 bg-elevated backdrop-blur',
          th: 'py-1.5 sm:py-2 px-2 sm:px-3 text-[9px] sm:text-[10px] bg-elevated border-0 [&.sticky]:sticky [&.sticky]:!bg-elevated [&.sticky]:z-1 [&.sticky]:backdrop-blur',
          tbody: '[&>tr]:hover:bg-neutral-100 [&>tr]:dark:hover:bg-neutral-800 [&>tr]:transition-colors [&>tr]:duration-200 [&>tr]:cursor-pointer',
          td: 'empty:p-0 py-1.5 sm:py-2 px-2 sm:px-3 text-[13px] sm:text-md bg-default backdrop-blur border-0 [&.sticky]:sticky [&.sticky]:!bg-default [&.sticky]:z-1 [&.sticky]:backdrop-blur group-hover:bg-neutral-100 dark:group-hover:bg-neutral-800 [&.sticky]:group-hover:!bg-neutral-100 [&.sticky]:dark:group-hover:!bg-neutral-800',
          tr: 'h-auto border-0 group',
          separator: 'hidden'
        }"
        sticky
        class="flex-1"
      >
        <!-- Headers Customizados para Ordenação -->
        <!-- eslint-disable-next-line vue/valid-v-for -->
        <template
          v-for="(col, index) in columns"
          :key="index"
          #[getHeaderSlotName(col)]="{ column }"
        >
          <TableColumnHeader
            :column="column"
            :column-config="col"
            :show-filters="false"
            :is-filterable="false"
          />
        </template>

        <!-- Slot para renderizar cabeçalhos de grupo e ativos -->
        <template #asset_info-cell="{ row }">
          <!-- Linha de grupo -->
          <div
            v-if="row.getIsGrouped()"
            class="flex items-center gap-1.5 sm:gap-2 py-0.5 sm:py-1"
            :style="{ paddingLeft: getRowIndentation(row.depth) }"
          >
            <UButton
              color="neutral"
              variant="ghost"
              :icon="row.getIsExpanded() ? 'i-heroicons-chevron-down-20-solid' : 'i-heroicons-chevron-right-20-solid'"
              size="sm"
              class="flex-shrink-0 -ml-1 sm:-ml-2"
              @click.stop="row.toggleExpanded()"
            />
            <div class="flex flex-col">
              <span class="font-bold text-[10px] sm:text-xs text-default">
                {{ getGroupLabel(row) }}
              </span>
              <span
                v-if="getGroupSubLabel()"
                class="text-[9px] sm:text-[10px] text-muted font-normal"
              >
                {{ getGroupSubLabel() }}
              </span>
            </div>
          </div>
          <!-- Linha de ativo -->
          <div
            v-else
            class="flex items-center gap-1 sm:gap-3 min-w-[80px] sm:min-w-[200px] max-w-[100px] sm:max-w-none"
            :style="{ paddingLeft: getRowIndentation(row.depth) }"
          >
            <UAvatar
              :src="row.original.imagem_ativo || undefined"
              :alt="row.original.codigo_negociacao || undefined"
              size="xs"
              class="flex-shrink-0 sm:!w-8 sm:!h-8"
            />
            <div class="flex flex-col min-w-0">
              <span class="font-medium text-[9px] sm:text-xs text-default truncate">{{ row.original.codigo_negociacao }}</span>
              <span class="hidden sm:block text-[9px] sm:text-[10px] text-muted truncate">{{ row.original.nome_ativo }}</span>
            </div>
          </div>
        </template>

        <!-- Nota: A coluna 'nome_ativo' agora tem um renderizador 'cell' no composable para lidar com grupos.
             O slot abaixo só será usado se o 'cell' renderer não for definido ou se o UTable preferir o slot.
             Como definimos 'cell' para 'nome_ativo', este slot pode ser ignorado para essa coluna.
             Mas para garantir, mantemos aqui caso a lógica mude.
             Entretanto, para as outras colunas, precisamos garantir que não quebrem em linhas de grupo.
             O template itera sobre todas as colunas.
        -->

        <!-- Formatação de Datas (não definidas no composable) -->
        <template #data_emissao-cell="{ row }">
          <span v-if="!row.getIsGrouped()">{{ formatDate(row.original.data_emissao) }}</span>
        </template>
        <template #data_proximo_cupao-cell="{ row }">
          <span v-if="!row.getIsGrouped()">{{ formatDate(row.original.data_proximo_cupao) }}</span>
        </template>

        <template #empty>
          <div class="flex flex-col items-center justify-center py-12">
            <div
              v-if="loading && tableData.length === 0"
              class="flex flex-col items-center"
            >
              <UIcon
                name="i-lucide-loader-circle"
                class="w-8 h-8 text-neutral-400 mb-3 animate-spin"
              />
              <span
                class="text-sm text-muted"
              >
                A carregar carteira...
              </span>
            </div>
            <div
              v-else
              class="flex flex-col items-center"
            >
              <UIcon
                name="i-lucide-inbox"
                class="w-8 h-8 text-neutral-400 mb-3"
              />
              <span class="text-sm text-muted">Nenhuma posição encontrada na carteira</span>
            </div>
          </div>
        </template>
      </UTable>

      <!-- Controles de Paginação -->
      <TablePaginationControls
        :table="table"
        :total-items="totalItems"
        :select-options="pageSizeSelectOptions"
        :start-item="startItem"
        :end-item="endItem"
      />
    </div>
  </div>
</template>
