<script setup lang="ts">
import type { WatchlistWithItems } from '~/types/shared/Watchlist'
import type { AssetSelectOption } from '~/types/shared/Asset'
import type { WatchlistData } from '~/types/shared/WatchlistData'

// Props para dados da watchlist
defineProps<{
  filteredWatchlist: WatchlistData[]
  showColumnFilters: boolean
  watchlists: WatchlistWithItems[]
  selectedWatchlistId: number | null
  watchlistsLoading: boolean
}>()

const emit = defineEmits<{
  'export': []
  'toggle-filters': []
  'open-filters': []
  'select-watchlist': [id: number]
  'create-watchlist': [name: string]
  'edit-watchlist': [id: number, name: string]
  'delete-watchlist': [id: number]
  'add-asset': [asset: AssetSelectOption]
}>()

// Estado do ativo selecionado
const selectedAsset = ref<AssetSelectOption | undefined>(undefined)

// Adicionar ativo selecionado
watch(selectedAsset, (newAsset) => {
  if (newAsset) {
    emit('add-asset', newAsset)
    // Limpar seleção após adicionar
    selectedAsset.value = undefined
  }
})
</script>

<template>
  <div class="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4">
    <!-- Lado esquerdo: Dropdown e Pesquisa -->
    <div class="flex flex-col lg:flex-row lg:items-center gap-4">
      <!-- Dropdown e Pesquisa -->
      <div class="flex items-center gap-3">
        <!-- Dropdown Watchlists -->
        <InsightsWatchlistDropdown
          :watchlists="watchlists"
          :selected-watchlist-id="selectedWatchlistId"
          :loading="watchlistsLoading"
          @select-watchlist="(id) => emit('select-watchlist', id)"
          @create-watchlist="(name) => emit('create-watchlist', name)"
          @edit-watchlist="(id, name) => emit('edit-watchlist', id, name)"
          @delete-watchlist="(id) => emit('delete-watchlist', id)"
        />

        <!-- Seleção de Ativo -->
        <div class="min-w-[200px] sm:min-w-[300px]">
          <CommonAssetSelect
            v-model="selectedAsset"
            placeholder="Adicionar novo ativo"
            icon="i-lucide-search"
          />
        </div>
      </div>
    </div>

    <!-- Ações -->
    <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
      <div class="flex gap-2 shrink-0 min-w-fit">
        <!-- Botão de Exportação -->
        <UButton
          icon="i-lucide-download"
          color="neutral"
          variant="outline"
          size="md"
          aria-label="Exportar para Excel"
          @click="emit('export')"
        />

        <!-- Botão Toggle Filtros -->
        <UButton
          :icon="showColumnFilters ? 'i-lucide-filter' : 'i-lucide-filter'"
          :color="showColumnFilters ? 'primary' : 'error'"
          variant="outline"
          size="md"
          :aria-label="showColumnFilters ? 'Esconder filtros' : 'Mostrar filtros'"
          @click="emit('toggle-filters')"
        />

        <!-- Botão Configurar Colunas -->
        <UButton
          icon="i-lucide-settings-2"
          color="neutral"
          variant="outline"
          size="md"
          aria-label="Configurar colunas"
          @click="emit('open-filters')"
        />
      </div>
    </div>
  </div>
</template>
