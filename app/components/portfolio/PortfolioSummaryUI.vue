<script setup lang="ts">
import { ref, computed } from 'vue'
import { usePortfolioSummary } from '~/composables/portfolio/usePortfolioSummary'
import { useFormatters } from '~/composables/useFormatters'

const { summary, loading, ratesLoading } = usePortfolioSummary()
const { formatCurrency, formatPercent } = useFormatters()

// Estado do carrossel (0 = primeira posição, 1 = segunda posição, 2 = terceira posição no mobile)
const currentPage = ref(0)

// Detectar se é mobile
const isMobile = ref(false)

// Configuração responsiva do carrossel
const carouselConfig = computed(() => {
  if (isMobile.value) {
    // Mobile: 3 páginas com distribuição específica
    const cards = allCards.value
    return {
      totalPages: 3,
      pages: [
        // Página 1: Variação do Dia, Potenciais Valias, Valor Investido, Valor de Mercado Líquido
        [cards[0], cards[5], cards[1], cards[6]], // índices: 0, 5, 1, 6
        // Página 2: Valor de Mercado, Potenciais Valias Líquidas, Juros Recebidos, Dividendos Recebidos
        [cards[2], cards[7], cards[3], cards[8]], // índices: 2, 7, 3, 8
        // Página 3: Lucros na Venda, Lucros Realizados
        [cards[4], cards[9]] // índices: 4, 9
      ]
    }
  } else {
    // Desktop: 2 páginas (linha 1 e linha 2)
    return {
      totalPages: 2,
      pages: []
    }
  }
})

// Função para detectar mobile
const checkMobile = () => {
  const wasMobile = isMobile.value
  isMobile.value = window.innerWidth < 768 // md breakpoint
  // Reset página quando muda entre mobile/desktop
  if (wasMobile !== isMobile.value) {
    currentPage.value = 0
  }
}

// Lifecycle
onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})

type ColorType = 'success' | 'neutral' | 'red'

interface CardData {
  label: string
  value: string
  colorType: ColorType
  subLabel?: string
  subValue?: string
  subColorType?: ColorType
}

const textClasses: Record<string, string> = {
  label: 'text-[10px] sm:text-xs text-muted font-medium',
  value: 'text-xs sm:text-sm font-bold',
  subValue: 'text-[10px] sm:text-xs font-medium',
  subLabel: 'text-[9px] sm:text-[10px] text-muted',
  success: 'text-success',
  neutral: 'text-default',
  red: 'text-error'
}

function getColor(val: number): ColorType {
  return val > 0 ? 'success' : (val < 0 ? 'red' : 'neutral')
}

function percInvestido(val: number): string {
  return formatPercent(summary.value.valor_investido !== 0 ? (val / summary.value.valor_investido) * 100 : 0)
}

// Todos os 10 cards (5 colunas x 2 linhas)
const allCards = computed<CardData[]>(() => {
  return [
    // Linha 1: 5 cards
    {
      label: 'Variação do Dia',
      value: formatCurrency(summary.value.variacao_dia),
      colorType: getColor(summary.value.variacao_dia),
      subLabel: 'vs dia anterior',
      subValue: formatPercent(summary.value.perc_variacao_dia * 100),
      subColorType: getColor(summary.value.variacao_dia)
    },
    {
      label: 'Valor Investido',
      value: formatCurrency(summary.value.valor_investido),
      colorType: 'neutral',
      subLabel: 'Ativos',
      subValue: summary.value.total_ativos.toString(),
      subColorType: 'neutral'
    },
    {
      label: 'Valor de Mercado',
      value: formatCurrency(summary.value.valor_mercado),
      colorType: 'neutral',
      subLabel: 'por segundo',
      subValue: formatCurrency(summary.value.crescimento_por_segundo),
      subColorType: getColor(summary.value.crescimento_por_segundo)
    },
    {
      label: 'Juros Recebidos',
      value: formatCurrency(summary.value.juros_recebidos),
      colorType: 'success',
      subLabel: 'do valor investido',
      subValue: percInvestido(summary.value.juros_recebidos),
      subColorType: 'success'
    },
    {
      label: 'Lucros na Venda',
      value: formatCurrency(summary.value.lucros_liquidos),
      colorType: getColor(summary.value.lucros_liquidos),
      subLabel: 'do valor investido',
      subValue: percInvestido(summary.value.lucros_liquidos),
      subColorType: getColor(summary.value.lucros_liquidos)
    },
    // Linha 2: 5 cards
    {
      label: 'Potenciais Valias',
      value: formatCurrency(summary.value.mais_valias_potenciais),
      colorType: getColor(summary.value.mais_valias_potenciais),
      subLabel: 'do valor investido',
      subValue: formatPercent(summary.value.perc_retorno_total * 100),
      subColorType: getColor(summary.value.perc_retorno_total)
    },
    {
      label: 'Valor de Mercado Líquido',
      value: formatCurrency(summary.value.valor_mercado_liquido),
      colorType: 'neutral',
      subLabel: 'do valor de mercado',
      subValue: formatPercent(summary.value.perc_liquido_sobre_mercado * 100),
      subColorType: 'neutral'
    },
    {
      label: 'Potenciais Valias Líquidas',
      value: formatCurrency(summary.value.mais_valias_liquidas),
      colorType: getColor(summary.value.mais_valias_liquidas),
      subLabel: 'do valor investido',
      subValue: formatPercent(summary.value.perc_retorno_liquido * 100),
      subColorType: getColor(summary.value.perc_retorno_liquido)
    },
    {
      label: 'Dividendos Recebidos',
      value: formatCurrency(summary.value.dividendos_recebidos),
      colorType: 'success',
      subLabel: 'do valor investido',
      subValue: percInvestido(summary.value.dividendos_recebidos),
      subColorType: 'success'
    },
    {
      label: 'Lucros Realizados',
      value: formatCurrency(summary.value.lucro_total),
      colorType: getColor(summary.value.lucro_total),
      subLabel: 'do valor investido',
      subValue: percInvestido(summary.value.lucro_total),
      subColorType: getColor(summary.value.lucro_total)
    }
  ]
})

// Separar em linha 1 (índices 0-4) e linha 2 (índices 5-9)
const row1Cards = computed(() => allCards.value.slice(0, 5))
const row2Cards = computed(() => allCards.value.slice(5, 10))
</script>

<template>
  <UCard
    :ui="{
      root: 'w-full h-full bg-white dark:bg-neutral-900 ring-1 ring-neutral-200 dark:ring-neutral-800 divide-y divide-neutral-200 dark:divide-neutral-800 flex flex-col',
      header: 'px-3 py-2 sm:px-4 shrink-0',
      body: 'px-3 py-2 sm:px-4 flex-1 flex flex-col justify-center overflow-hidden'
    }"
  >
    <template #header>
      <div class="flex items-center justify-between w-full h-6">
        <div class="flex items-center gap-2">
          <h3 class="text-xs font-medium text-default">
            Resumo
          </h3>
          <span class="text-[9px] text-muted font-normal">(Valores em AOA)</span>
          <UIcon
            v-if="ratesLoading"
            name="i-heroicons-arrow-path"
            class="w-3 h-3 text-muted animate-spin"
          />
        </div>
      </div>
    </template>

    <div class="flex flex-col gap-4">
      <!-- Container do carrossel com overflow hidden -->
      <div class="overflow-hidden">
        <!-- Desktop: Layout original com 2 linhas -->
        <div
          v-if="!isMobile"
          class="flex flex-col gap-y-4 transition-transform duration-300 ease-in-out"
          :style="{ transform: `translateX(-${currentPage * 12}%)` }"
        >
          <!-- Linha 1 -->
          <div class="grid grid-cols-5 gap-x-4 w-[119%]">
            <div
              v-for="(card, index) in row1Cards"
              :key="'r1-' + index"
              class="flex flex-col gap-1 text-left min-w-0 overflow-hidden"
            >
              <span
                :class="textClasses.label"
                class="truncate"
              >
                {{ card.label }}
              </span>
              <USkeleton
                v-if="loading && summary.total_ativos === 0"
                class="h-8 w-full"
              />
              <div
                v-else
                class="flex flex-col gap-1 min-w-0"
              >
                <span
                  :class="[textClasses.value, textClasses[card.colorType]]"
                  class="truncate"
                >
                  {{ card.value }}
                </span>
                <div
                  v-if="card.subValue"
                  class="flex items-center gap-1 min-w-0 overflow-hidden"
                >
                  <span
                    :class="[textClasses.subValue, textClasses[card.subColorType || 'neutral']]"
                    class="shrink-0"
                  >
                    {{ card.subValue }}
                  </span>
                  <span
                    :class="textClasses.subLabel"
                    class="truncate"
                  >
                    {{ card.subLabel }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Linha 2 -->
          <div class="grid grid-cols-5 gap-x-4 w-[119%]">
            <div
              v-for="(card, index) in row2Cards"
              :key="'r2-' + index"
              class="flex flex-col gap-1 text-left min-w-0 overflow-hidden"
            >
              <span
                :class="textClasses.label"
                class="truncate"
              >
                {{ card.label }}
              </span>
              <USkeleton
                v-if="loading && summary.total_ativos === 0"
                class="h-8 w-full"
              />
              <div
                v-else
                class="flex flex-col gap-1 min-w-0"
              >
                <span
                  :class="[textClasses.value, textClasses[card.colorType]]"
                  class="truncate"
                >
                  {{ card.value }}
                </span>
                <div
                  v-if="card.subValue"
                  class="flex items-center gap-1 min-w-0 overflow-hidden"
                >
                  <span
                    :class="[textClasses.subValue, textClasses[card.subColorType || 'neutral']]"
                    class="shrink-0"
                  >
                    {{ card.subValue }}
                  </span>
                  <span
                    :class="textClasses.subLabel"
                    class="truncate"
                  >
                    {{ card.subLabel }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Mobile: Layout com 3 páginas -->
        <div
          v-else
          class="transition-transform duration-300 ease-in-out"
          :style="{ transform: `translateX(-${currentPage * 100}%)` }"
        >
          <div class="flex w-[300%]">
            <!-- Página 1: 4 cards (2x2) -->
            <div class="w-1/3 px-2">
              <div class="grid grid-cols-2 gap-3">
                <div
                  v-for="(card, index) in carouselConfig.pages[0]"
                  :key="'mobile-p1-' + index"
                  class="flex flex-col gap-1 text-left min-w-0 overflow-hidden"
                >
                  <span
                    v-if="card"
                    :class="textClasses.label"
                    class="truncate"
                  >
                    {{ card.label }}
                  </span>
                  <USkeleton
                    v-if="loading && summary.total_ativos === 0"
                    class="h-8 w-full"
                  />
                  <div
                    v-else-if="card"
                    class="flex flex-col gap-1 min-w-0"
                  >
                    <span
                      :class="[textClasses.value, textClasses[card.colorType]]"
                      class="truncate"
                    >
                      {{ card.value }}
                    </span>
                    <div
                      v-if="card.subValue"
                      class="flex items-center gap-1 min-w-0 overflow-hidden"
                    >
                      <span
                        :class="[textClasses.subValue, textClasses[card.subColorType || 'neutral']]"
                        class="shrink-0 text-[9px]"
                      >
                        {{ card.subValue }}
                      </span>
                      <span
                        :class="textClasses.subLabel"
                        class="truncate text-[8px]"
                      >
                        {{ card.subLabel }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Página 2: 4 cards (2x2) -->
            <div class="w-1/3 px-2">
              <div class="grid grid-cols-2 gap-3 h-full">
                <div
                  v-for="(card, index) in carouselConfig.pages[1]"
                  :key="'mobile-p2-' + index"
                  class="flex flex-col gap-1 text-left min-w-0 overflow-hidden"
                >
                  <span
                    v-if="card"
                    :class="textClasses.label"
                    class="truncate"
                  >
                    {{ card.label }}
                  </span>
                  <USkeleton
                    v-if="loading && summary.total_ativos === 0"
                    class="h-8 w-full"
                  />
                  <div
                    v-else-if="card"
                    class="flex flex-col gap-1 min-w-0"
                  >
                    <span
                      :class="[textClasses.value, textClasses[card.colorType]]"
                      class="truncate"
                    >
                      {{ card.value }}
                    </span>
                    <div
                      v-if="card.subValue"
                      class="flex items-center gap-1 min-w-0 overflow-hidden"
                    >
                      <span
                        :class="[textClasses.subValue, textClasses[card.subColorType || 'neutral']]"
                        class="shrink-0 text-[9px]"
                      >
                        {{ card.subValue }}
                      </span>
                      <span
                        :class="textClasses.subLabel"
                        class="truncate text-[8px]"
                      >
                        {{ card.subLabel }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Página 3: 2 cards (vertical) -->
            <div class="w-1/3 px-2">
              <div class="grid grid-cols-1 gap-3 h-full">
                <div
                  v-for="(card, index) in carouselConfig.pages[2]"
                  :key="'mobile-p3-' + index"
                  class="flex flex-col gap-1 text-left min-w-0 overflow-hidden"
                >
                  <span
                    v-if="card"
                    :class="textClasses.label"
                    class="truncate"
                  >
                    {{ card.label }}
                  </span>
                  <USkeleton
                    v-if="loading && summary.total_ativos === 0"
                    class="h-8 w-full"
                  />
                  <div
                    v-else-if="card"
                    class="flex flex-col gap-1 min-w-0"
                  >
                    <span
                      :class="[textClasses.value, textClasses[card.colorType]]"
                      class="truncate"
                    >
                      {{ card.value }}
                    </span>
                    <div
                      v-if="card.subValue"
                      class="flex items-center gap-1 min-w-0 overflow-hidden"
                    >
                      <span
                        :class="[textClasses.subValue, textClasses[card.subColorType || 'neutral']]"
                        class="shrink-0 text-[9px]"
                      >
                        {{ card.subValue }}
                      </span>
                      <span
                        :class="textClasses.subLabel"
                        class="truncate text-[8px]"
                      >
                        {{ card.subLabel }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Indicadores do carrossel (bolinhas) -->
      <div class="flex justify-center gap-2">
        <button
          v-for="pageIndex in carouselConfig.totalPages"
          :key="pageIndex - 1"
          type="button"
          class="w-2 h-2 rounded-full transition-colors"
          :class="currentPage === pageIndex - 1 ? 'bg-neutral-800 dark:bg-white' : 'bg-neutral-300 dark:bg-neutral-600 hover:bg-neutral-400 dark:hover:bg-neutral-500'"
          @click="currentPage = pageIndex - 1"
        />
      </div>
    </div>
  </UCard>
</template>
