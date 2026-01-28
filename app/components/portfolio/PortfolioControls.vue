<script setup lang="ts">
import { format, subDays, startOfYear, subMonths, endOfMonth } from 'date-fns'
import { pt } from 'date-fns/locale'
import { storeToRefs } from 'pinia'
import ClientSelect from '~/components/settings/ClientSelect.vue'
import { usePortfolioStore } from '~/stores/portfolio'

// Props e Emits
defineProps<{
  loading?: boolean
  selectedClientId?: number
  isGestor?: boolean
}>()

defineEmits<{
  'export': []
  'update:selectedClientId': [id: number | undefined]
}>()

// Store do Portfolio
const portfolioStore = usePortfolioStore()
const { selectedDate } = storeToRefs(portfolioStore)
const { setSelectedDate } = portfolioStore

// UI state para o popover
const isDatePickerOpen = ref(false)

// Opções rápidas de data
const dateShortcuts = [
  { label: 'Hoje', getDate: () => new Date() },
  { label: 'Ontem', getDate: () => subDays(new Date(), 1) },
  { label: 'Fim do Mês Anterior', getDate: () => endOfMonth(subMonths(new Date(), 1)) },
  { label: 'Início do Ano', getDate: () => startOfYear(new Date()) }
]

const formattedDate = computed(() => {
  return format(selectedDate.value, 'd \'de\' MMMM, yyyy', { locale: pt })
})

const handleShortcutSelect = async (getDate: () => Date) => {
  await setSelectedDate(getDate())
  isDatePickerOpen.value = false
}

const handleCustomDateChange = async (event: Event) => {
  const value = (event.target as HTMLInputElement).value
  if (value) {
    await setSelectedDate(new Date(value))
  }
}
</script>

<template>
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 py-4 border-b border-neutral-200 dark:border-neutral-800 mb-6">
    <!-- Filters Container: Client & Date -->
    <div class="flex items-center gap-2 w-full sm:w-auto order-1 sm:order-none">
      <!-- Client Selector (First on mobile and desktop if present) -->
      <!-- Envolvido em ClientOnly para evitar mismatch de hidratação -->
      <ClientOnly>
        <ClientSelect
          v-if="isGestor"
          :model-value="selectedClientId"
          placeholder="Filtrar cliente..."
          show-my-transactions
          custom-label="Minhas Contas"
          class="flex-1 sm:flex-none sm:w-48"
          @update:model-value="$emit('update:selectedClientId', $event)"
        />
      </ClientOnly>

      <!-- Export Button (Middle on mobile, last on desktop context) -->
      <div class="flex items-center sm:hidden">
        <UTooltip text="Exportar Relatório">
          <UButton
            icon="i-heroicons-arrow-down-tray"
            color="neutral"
            variant="outline"
            @click="$emit('export')"
          />
        </UTooltip>
      </div>

      <!-- Date Picker (Last on mobile, First on desktop context) -->
      <!-- On mobile: Icon only. On tablet/desktop: Full button. -->
      <div class="flex items-center sm:order-first">
        <UPopover
          v-model:open="isDatePickerOpen"
          :content="{ side: 'bottom', align: 'start' }"
        >
          <template #anchor>
            <UButton
              id="date-picker-trigger"
              name="date-picker-trigger"
              icon="i-heroicons-calendar"
              color="neutral"
              variant="outline"
              class="min-w-0 sm:min-w-[200px] justify-start font-normal"
              @click="isDatePickerOpen = !isDatePickerOpen"
            >
              <span class="hidden sm:inline">
                <ClientOnly>
                  {{ formattedDate }}
                  <template #fallback>
                    <span class="animate-pulse bg-gray-200 dark:bg-gray-800 rounded h-4 w-24 inline-block" />
                  </template>
                </ClientOnly>
              </span>
            </UButton>
          </template>

          <template #content>
            <div class="p-2 flex flex-col gap-1 min-w-[200px]">
              <!-- Title -->
              <div class="px-2 py-1.5 text-xs font-semibold text-muted uppercase">
                Data de Referência
              </div>

              <!-- Shortcuts -->
              <UButton
                v-for="shortcut in dateShortcuts"
                :key="shortcut.label"
                color="neutral"
                variant="ghost"
                size="sm"
                class="justify-start w-full"
                @click="handleShortcutSelect(shortcut.getDate)"
              >
                {{ shortcut.label }}
              </UButton>

              <USeparator class="my-1" />

              <!-- Custom Date Input (HTML5 default for now for simplicity/robustness) -->
              <div class="px-2 py-1">
                <label
                  for="custom-date-filter"
                  class="text-[10px] text-muted font-medium mb-1 block"
                >Data Personalizada</label>
                <input
                  id="custom-date-filter"
                  name="custom-date-filter"
                  type="date"
                  autocomplete="off"
                  class="w-full text-sm bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded px-2 py-1 outline-none focus:border-primary-500 transition-colors"
                  :value="format(selectedDate, 'yyyy-MM-dd')"
                  @change="handleCustomDateChange"
                >
              </div>
            </div>
          </template>
        </UPopover>
      </div>
    </div>

    <!-- Right Side Actions (Desktop Only for Export) -->
    <div class="hidden sm:flex items-center gap-2">
      <UTooltip text="Exportar Relatório">
        <UButton
          icon="i-heroicons-arrow-down-tray"
          color="neutral"
          variant="outline"
          @click="$emit('export')"
        />
      </UTooltip>
    </div>
  </div>
</template>
