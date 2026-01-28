<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useUserProfileStore } from '~/stores/userProfile'

const props = defineProps<{
  visibleColumns: string[]
}>()

const emit = defineEmits<{
  'update:visibleColumns': [columns: string[]]
  'close': []
}>()

const userProfileStore = useUserProfileStore()
const { isGestor } = storeToRefs(userProfileStore)

// Definir todas as colunas disponíveis organizadas por categoria
const columnCategories = computed(() => {
  const categories = [
    {
      name: 'Informação Básica',
      columns: [
        { id: 'conta_custodia', label: 'Conta', required: true },
        { id: 'tipo_transacao', label: 'Tipo' },
        { id: 'data_liquidacao', label: 'Data Liquidação' },
        { id: 'mercado', label: 'Mercado' }
      ]
    },
    {
      name: 'Ativo',
      columns: [
        { id: 'codigo_negociacao', label: 'Código/Ativo' },
        { id: 'isin', label: 'ISIN' },
        { id: 'tipo_ativo', label: 'Tipo Ativo' },
        { id: 'sector', label: 'Setor' },
        { id: 'data_emissao', label: 'Data Emissão' },
        { id: 'data_maturidade', label: 'Data Vencimento' }
      ]
    },
    {
      name: 'Valores e Quantidade',
      columns: [
        { id: 'quantidade', label: 'Quantidade' },
        { id: 'preco', label: 'Preço' },
        { id: 'preco_medio', label: 'Preço Médio' },
        { id: 'custo_compra', label: 'Custo Compra' },
        { id: 'preco_medio_dirty', label: 'Average Dirty Price' },
        { id: 'custo_compra_dirty', label: 'Acquisition Dirty Cost' },
        { id: 'margem_venda', label: 'Margem de Venda' },
        { id: 'lucros_realizados', label: 'Lucros Realizados' },
        { id: 'valor_nominal', label: 'Valor Nominal' },
        { id: 'taxa_cupao', label: 'Taxa Cupão' }
      ]
    },
    {
      name: 'Juros e Impostos',
      columns: [
        { id: 'juros_corridos_brutos', label: 'Juros Brutos' },
        { id: 'iac', label: 'IAC' },
        { id: 'juros_corridos_liquidos', label: 'Juros Líquidos' },
        { id: 'iva', label: 'IVA' }
      ]
    },
    {
      name: 'Comissões e Totais',
      columns: [
        { id: 'comissao_correctora', label: 'Com. Corretora' },
        { id: 'comissao_cevama', label: 'Com. CEVAMA' },
        { id: 'comissao_bodiva', label: 'Com. BODIVA' },
        { id: 'total_movimentar', label: 'Valor Total/Líquido' }
      ]
    }
  ]

  // Adicionar coluna de cliente se for gestor
  if (isGestor.value && categories[0]) {
    categories[0].columns.splice(1, 0, { id: 'cliente_nome', label: 'Cliente' })
  }

  return categories
})

// Estado local das colunas visíveis
const localVisibleColumns = ref<string[]>([...props.visibleColumns])

// Busca
const searchQuery = ref('')

// Filtrar categorias e colunas baseado na busca
const filteredCategories = computed(() => {
  if (!searchQuery.value) return columnCategories.value

  const query = searchQuery.value.toLowerCase()

  return columnCategories.value
    .map(category => ({
      ...category,
      columns: category.columns.filter(col =>
        col.label.toLowerCase().includes(query)
      )
    }))
    .filter(category => category.columns.length > 0)
})

// Verificar se uma coluna está visível
const isColumnVisible = (columnId: string) => {
  return localVisibleColumns.value.includes(columnId)
}

// Toggle de uma coluna
const toggleColumn = (columnId: string, required: boolean = false) => {
  if (required) return // Não permitir desabilitar colunas obrigatórias

  const index = localVisibleColumns.value.indexOf(columnId)
  if (index > -1) {
    localVisibleColumns.value.splice(index, 1)
  } else {
    localVisibleColumns.value.push(columnId)
  }
}

// Selecionar todas as colunas
const selectAll = () => {
  const allColumns = columnCategories.value.flatMap(cat => cat.columns.map(col => col.id))
  localVisibleColumns.value = [...allColumns]
}

// Desselecionar todas (exceto obrigatórias)
const deselectAll = () => {
  const requiredColumns = columnCategories.value
    .flatMap(cat => cat.columns)
    .filter(col => col.required)
    .map(col => col.id)

  localVisibleColumns.value = [...requiredColumns]
}

// Aplicar filtros
const applyFilters = () => {
  emit('update:visibleColumns', [...localVisibleColumns.value])
}

// Resetar para padrão
const resetToDefault = () => {
  const defaultColumns = [
    'conta_custodia',
    'tipo_transacao',
    'data_liquidacao',
    'codigo_negociacao',
    'quantidade',
    'preco',
    'total_movimentar'
  ]

  if (isGestor.value) {
    defaultColumns.push('cliente_nome')
  }

  localVisibleColumns.value = [...defaultColumns]
}

// Contador de colunas visíveis
const visibleCount = computed(() => localVisibleColumns.value.length)
const totalCount = computed(() => columnCategories.value.flatMap(cat => cat.columns).length)

// Foco programático para resolver problema de aria-hidden
const searchInput = ref()

onMounted(() => {
  // Pequeno delay para garantir que a animação do drawer iniciou/terminou
  setTimeout(() => {
    searchInput.value?.input?.focus()
  }, 100)
})
</script>

<template>
  <div class="flex flex-col h-full">
    <!-- Header -->
    <div class="p-6 border-b border-neutral-200 dark:border-neutral-800">
      <h3 class="text-lg font-semibold text-neutral-900 dark:text-white mb-4">
        Filtros de Colunas
      </h3>

      <!-- Busca -->
      <UInput
        ref="searchInput"
        v-model="searchQuery"
        icon="i-lucide-search"
        placeholder="Buscar colunas..."
        class="mb-4 w-full"
      />

      <!-- Contador e ações rápidas -->
      <div class="flex flex-col gap-2">
        <span class="text-sm text-neutral-600 dark:text-neutral-400">
          {{ visibleCount }} de {{ totalCount }} colunas selecionadas
        </span>
        <div class="flex gap-2">
          <UButton
            size="xs"
            variant="ghost"
            label="Selecionar Todas"
            aria-label="Selecionar todas as colunas"
            @click="selectAll"
          />
          <UButton
            size="xs"
            variant="ghost"
            label="Limpar"
            aria-label="Limpar seleção de colunas"
            @click="deselectAll"
          />
          <UButton
            size="xs"
            variant="ghost"
            label="Padrão"
            aria-label="Restaurar colunas padrão"
            @click="resetToDefault"
          />
        </div>
      </div>
    </div>

    <!-- Lista de colunas -->
    <div class="flex-1 overflow-y-auto p-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div
          v-for="category in filteredCategories"
          :key="category.name"
          class="space-y-2"
        >
          <h4 class="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
            {{ category.name }}
          </h4>

          <div class="space-y-1">
            <label
              v-for="column in category.columns"
              :key="column.id"
              class="flex items-center gap-2 p-2 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              :class="{ 'opacity-50 cursor-not-allowed': column.required }"
            >
              <UCheckbox
                :model-value="isColumnVisible(column.id)"
                :disabled="column.required"
                @update:model-value="() => toggleColumn(column.id, column.required)"
              />
              <span class="text-sm text-neutral-700 dark:text-neutral-300">
                {{ column.label }}
                <span
                  v-if="column.required"
                  class="text-xs text-neutral-500"
                >(obrigatório)</span>
              </span>
            </label>
          </div>
        </div>
      </div>
    </div>

    <!-- Footer com ações -->
    <div class="p-6 border-t border-neutral-200 dark:border-neutral-800 flex justify-end gap-2">
      <UButton
        color="neutral"
        variant="outline"
        label="Cancelar"
        aria-label="Cancelar e fechar filtros"
        @click="emit('close')"
      />
      <UButton
        color="primary"
        label="Aplicar Filtros"
        aria-label="Aplicar filtros de colunas"
        @click="() => { applyFilters(); emit('close') }"
      />
    </div>
  </div>
</template>
