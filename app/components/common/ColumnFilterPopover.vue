<script setup lang="ts">
import type { FilterType, ColumnFilterValue } from '~/composables/useTableColumnFilters'
import { useColumnFilter } from '~/composables/useColumnFilter'

const props = defineProps<{
  columnId: string
  filterType: FilterType
  filterValue?: ColumnFilterValue
  filterOptions?: string[]
  columnData?: unknown[]
  placeholder?: string
  preserveOrder?: boolean // Preservar ordem original dos dados
}>()

const emit = defineEmits<{
  'update:filterValue': [value: ColumnFilterValue | undefined]
  'apply': []
  'clear': []
}>()

// Usar composable com a lógica
const {
  isOpen,
  searchQuery,
  visibleValues,
  hasMoreValues,
  hasFilterApplied,
  isAllSelected,
  isIndeterminate,
  showAdvancedInputs,
  showRangeMode,
  rangeMin,
  rangeMax,
  dateFrom,
  dateTo,
  groupedDates,
  formatValueForDisplay,
  toggleValue,
  selectOnly,
  isSelected,
  toggleAllSelection,
  showMoreValues,
  toggleYear,
  toggleMonth,
  isYearExpanded,
  isMonthExpanded,
  isYearSelected,
  isYearPartiallySelected,
  toggleYearSelection,
  isMonthSelected,
  toggleMonthSelection,
  applyFilter,
  clearFilter,
  applyRangeFilter
} = useColumnFilter(props)

// Handlers que emitem eventos
const handleApply = async () => {
  await applyFilter(value => emit('update:filterValue', value))
  emit('apply')
}

const handleClear = () => {
  clearFilter(value => emit('update:filterValue', value))
  emit('clear')
}

const handleApplyRange = () => {
  applyRangeFilter(value => emit('update:filterValue', value), props.filterType)
  emit('apply')
}

const handleSelectOnly = async (value: string) => {
  await selectOnly(value, handleApply)
}
</script>

<template>
  <UPopover
    v-model:open="isOpen"
    :ui="{ content: 'p-0 w-64' }"
  >
    <!-- Botão de trigger com indicador visual -->
    <div class="relative">
      <UButton
        :icon="hasFilterApplied ? 'i-lucide-filter-x' : 'i-lucide-filter'"
        :color="hasFilterApplied ? 'primary' : 'neutral'"
        variant="ghost"
        size="xs"
        :aria-label="`Filtrar ${columnId}`"
        class="hover:text-primary-600 dark:hover:text-primary-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors [&>span]:!w-3.5 [&>span]:!h-3.5"
      />
      <!-- Badge simples indicando filtro ativo -->
      <span
        v-if="hasFilterApplied"
        class="absolute -top-0.5 -right-0.5 w-2 h-2 bg-red-500 rounded-full"
      />
    </div>

    <template #content>
      <div class="flex flex-col max-h-96">
        <!-- Header com busca -->
        <div class="p-2 border-b border-neutral-200 dark:border-neutral-700">
          <UInput
            id="filter-search"
            v-model="searchQuery"
            name="filter-search"
            icon="i-lucide-search"
            placeholder="Pesquisar..."
            size="sm"
            class="w-full"
          />
        </div>

        <!-- Toggle modo intervalo -->
        <div
          v-if="showAdvancedInputs"
          class="px-2 py-1 border-b border-neutral-200 dark:border-neutral-700"
        >
          <UButton
            size="xs"
            variant="ghost"
            color="neutral"
            :icon="showRangeMode ? 'i-lucide-list' : 'i-lucide-sliders-horizontal'"
            :label="showRangeMode ? 'Lista de valores' : 'Filtrar por intervalo'"
            class="w-full justify-start"
            @click="showRangeMode = !showRangeMode"
          />
        </div>

        <!-- Modo intervalo: Datas -->
        <div
          v-if="showRangeMode && filterType === 'date'"
          class="p-2 space-y-2"
        >
          <div class="space-y-1">
            <label class="text-xs text-neutral-600 dark:text-neutral-400">De</label>
            <UInput
              id="filter-date-from"
              v-model="dateFrom"
              name="filter-date-from"
              type="date"
              size="sm"
              class="w-full"
            />
          </div>
          <div class="space-y-1">
            <label class="text-xs text-neutral-600 dark:text-neutral-400">Até</label>
            <UInput
              id="filter-date-to"
              v-model="dateTo"
              name="filter-date-to"
              type="date"
              size="sm"
              class="w-full"
            />
          </div>
          <UButton
            size="xs"
            class="w-full"
            label="Aplicar intervalo"
            @click="handleApplyRange"
          />
        </div>

        <!-- Modo intervalo: Números -->
        <div
          v-if="showRangeMode && (filterType === 'number' || filterType === 'currency' || filterType === 'percent')"
          class="p-2 space-y-2"
        >
          <div class="space-y-1">
            <label class="text-xs text-neutral-600 dark:text-neutral-400">Mínimo</label>
            <UInput
              id="filter-num-min"
              v-model.number="rangeMin"
              name="filter-num-min"
              type="number"
              step="any"
              size="sm"
              placeholder="Min"
              class="w-full"
            />
          </div>
          <div class="space-y-1">
            <label class="text-xs text-neutral-600 dark:text-neutral-400">Máximo</label>
            <UInput
              id="filter-num-max"
              v-model.number="rangeMax"
              name="filter-num-max"
              type="number"
              step="any"
              size="sm"
              placeholder="Max"
              class="w-full"
            />
          </div>
          <UButton
            size="xs"
            class="w-full"
            label="Aplicar intervalo"
            @click="handleApplyRange"
          />
        </div>

        <!-- Lista agrupada de datas -->
        <div
          v-if="!showRangeMode && filterType === 'date'"
          class="flex-1 overflow-y-auto max-h-52"
        >
          <!-- Select All para Datas -->
          <div
            v-if="groupedDates.length > 0"
            class="flex items-center gap-2 px-2 py-1.5 border-b border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer sticky top-0 bg-white dark:bg-neutral-900 z-10"
            @click="toggleAllSelection"
          >
            <UCheckbox
              id="filter-select-all-dates"
              :model-value="isAllSelected"
              :indeterminate="isIndeterminate"
              name="filter-select-all-dates"
              size="xs"
              @update:model-value="toggleAllSelection"
              @click.stop
            />
            <span class="text-sm font-medium text-neutral-900 dark:text-neutral-100 italic">
              (Selecionar Todos)
            </span>
          </div>

          <div
            v-if="groupedDates.length === 0"
            class="p-3 text-center text-sm text-neutral-500"
          >
            Nenhuma data encontrada
          </div>
          <div
            v-else
            class="py-1"
          >
            <!-- Anos -->
            <div
              v-for="yearGroup in groupedDates"
              :key="yearGroup.year"
              class="border-b border-neutral-100 dark:border-neutral-800 last:border-b-0"
            >
              <!-- Header Ano -->
              <div
                class="flex items-center gap-1 px-2 py-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                @click="toggleYear(yearGroup.year)"
              >
                <UButton
                  :icon="isYearExpanded(yearGroup.year) ? 'i-lucide-chevron-down' : 'i-lucide-chevron-right'"
                  variant="ghost"
                  color="neutral"
                  size="xs"
                  class="p-0"
                  @click.stop="toggleYear(yearGroup.year)"
                />
                <UCheckbox
                  :id="`year-${yearGroup.year}`"
                  :model-value="isYearSelected(yearGroup)"
                  :indeterminate="isYearPartiallySelected(yearGroup)"
                  :name="`year-${yearGroup.year}`"
                  size="xs"
                  @update:model-value="toggleYearSelection(yearGroup)"
                  @click.stop
                />
                <span class="flex-1 text-sm font-medium text-neutral-700 dark:text-neutral-300">
                  {{ yearGroup.year }}
                </span>
              </div>

              <!-- Meses -->
              <div
                v-if="isYearExpanded(yearGroup.year)"
                class="pl-4"
              >
                <div
                  v-for="monthData in yearGroup.months"
                  :key="`${yearGroup.year}-${monthData.month}`"
                >
                  <!-- Header Mês -->
                  <div
                    class="flex items-center gap-1 px-2 py-1 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer"
                    @click="toggleMonth(yearGroup.year, monthData.month)"
                  >
                    <UButton
                      :icon="isMonthExpanded(yearGroup.year, monthData.month) ? 'i-lucide-chevron-down' : 'i-lucide-chevron-right'"
                      variant="ghost"
                      color="neutral"
                      size="xs"
                      class="p-0"
                      @click.stop="toggleMonth(yearGroup.year, monthData.month)"
                    />
                    <UCheckbox
                      :id="`month-${yearGroup.year}-${monthData.month}`"
                      :model-value="isMonthSelected(monthData.days)"
                      :name="`month-${yearGroup.year}-${monthData.month}`"
                      size="xs"
                      @update:model-value="toggleMonthSelection(monthData.days)"
                      @click.stop
                    />
                    <span class="flex-1 text-sm text-neutral-600 dark:text-neutral-400">
                      {{ monthData.monthName }}
                    </span>
                    <span class="text-xs text-neutral-400">{{ monthData.days.length }}</span>
                  </div>

                  <!-- Dias -->
                  <div
                    v-if="isMonthExpanded(yearGroup.year, monthData.month)"
                    class="pl-6"
                  >
                    <div
                      v-for="dayData in monthData.days"
                      :key="dayData.value"
                      class="flex items-center gap-2 px-2 py-0.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/30 cursor-pointer"
                      @click="toggleValue(dayData.value)"
                    >
                      <UCheckbox
                        :id="`day-${dayData.value}`"
                        :model-value="isSelected(dayData.value)"
                        :name="`day-${dayData.value}`"
                        size="xs"
                        @update:model-value="toggleValue(dayData.value)"
                        @click.stop
                      />
                      <span class="text-sm text-neutral-600 dark:text-neutral-400">
                        {{ dayData.day }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Lista de valores (não-datas) -->
        <div
          v-if="!showRangeMode && filterType !== 'date'"
          class="flex-1 overflow-y-auto max-h-52"
        >
          <!-- Select All para Lista Comum -->
          <div
            v-if="visibleValues.length > 0"
            class="flex items-center gap-2 px-2 py-1.5 border-b border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer sticky top-0 bg-white dark:bg-neutral-900 z-10"
            @click="toggleAllSelection"
          >
            <UCheckbox
              id="filter-select-all"
              :model-value="isAllSelected"
              :indeterminate="isIndeterminate"
              name="filter-select-all"
              size="xs"
              @update:model-value="toggleAllSelection"
              @click.stop
            />
            <span class="text-sm font-medium text-neutral-900 dark:text-neutral-100 italic">
              (Selecionar Todos)
            </span>
          </div>

          <div
            v-if="visibleValues.length === 0"
            class="p-3 text-center text-sm text-neutral-500"
          >
            Nenhum valor encontrado
          </div>
          <div
            v-else
            class="py-1"
          >
            <div
              v-for="value in visibleValues"
              :key="value"
              class="flex items-center gap-2 px-2 py-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer group"
              @click="toggleValue(value)"
            >
              <UCheckbox
                :id="`filter-val-${value}`"
                :model-value="isSelected(value)"
                :name="`filter-val-${value}`"
                size="xs"
                @update:model-value="toggleValue(value)"
                @click.stop
              />
              <span class="flex-1 text-sm text-neutral-700 dark:text-neutral-300 truncate">
                {{ formatValueForDisplay(value) }}
              </span>
              <UButton
                size="xs"
                variant="ghost"
                color="neutral"
                icon="i-lucide-check"
                class="opacity-0 group-hover:opacity-100"
                title="Selecionar apenas este"
                @click.stop="handleSelectOnly(value)"
              />
            </div>

            <!-- Botão Carregar mais -->
            <div
              v-if="hasMoreValues"
              class="p-2 border-t border-neutral-100 dark:border-neutral-800"
            >
              <UButton
                size="xs"
                variant="ghost"
                color="neutral"
                icon="i-lucide-chevron-down"
                label="Carregar mais..."
                class="w-full"
                @click="showMoreValues"
              />
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div
          v-if="!showRangeMode"
          class="p-2 border-t border-neutral-200 dark:border-neutral-700 flex justify-end gap-2 bg-neutral-50 dark:bg-neutral-900/50"
        >
          <UButton
            size="xs"
            variant="ghost"
            color="neutral"
            label="Limpar"
            @click="handleClear"
          />
          <UButton
            size="xs"
            label="Aplicar"
            color="primary"
            class="px-3"
            @click="handleApply"
          />
        </div>
      </div>
    </template>
  </UPopover>
</template>
