import { format } from 'date-fns'
import { pt } from 'date-fns/locale'
import { storeToRefs } from 'pinia'
import { usePortfolioStore } from '~/stores/portfolio'
import { usePortfolioSummary } from '~/composables/portfolio/usePortfolioSummary'
import type { PortfolioItem } from '~/types/shared/PortfolioItem'

interface ExportColumn {
  key: string
  header: string
  formatter?: (value: unknown) => string | number
}

export const usePortfolioExport = () => {
  const portfolioStore = usePortfolioStore()
  const { displayPortfolio, selectedDate, isHistoricalMode } = storeToRefs(portfolioStore)
  const { summary } = usePortfolioSummary()
  const { formatCurrency, formatPercent } = useFormatters()

  /**
     * Colunas disponíveis para exportação com formatadores apropriados
     */
  const exportColumns: ExportColumn[] = [
    { key: 'nome_ativo', header: 'Ativo' },
    { key: 'tipo_ativo', header: 'Tipo' },
    { key: 'isin', header: 'ISIN' },
    { key: 'codigo_negociacao', header: 'Código' },
    { key: 'cliente_nome', header: 'Cliente' },
    { key: 'conta_custodia', header: 'Conta' },
    { key: 'correctora', header: 'Corretora' },
    { key: 'dias_corridos', header: 'Dias Corridos' },
    { key: 'alocacao_pct', header: 'Alocação %', formatter: v => formatPercent(v as number) },
    { key: 'quantidade', header: 'Quantidade' },
    { key: 'preco_medio', header: 'Preço Médio', formatter: v => v as number },
    { key: 'ultima_cotacao', header: 'Cotação', formatter: v => v as number },
    { key: 'valor_investido', header: 'Valor Investido', formatter: v => v as number },
    { key: 'vm_atual', header: 'Valor de Mercado', formatter: v => v as number },
    { key: 'variacao_vm', header: 'Variação VM', formatter: v => v as number },
    { key: 'mais_menos_valias', header: 'Valias Potenciais', formatter: v => v as number },
    { key: 'vm_liquido', header: 'VM Líquido', formatter: v => v as number },
    { key: 'valias_liquidas', header: 'Valias Líquidas', formatter: v => v as number },
    { key: 'juros_corridos_brutos', header: 'Juros Brutos', formatter: v => v as number },
    { key: 'juros_corridos_liquidos', header: 'Juros Líquidos', formatter: v => v as number },
    { key: 'comissao_bodiva', header: 'Com. BODIVA', formatter: v => v as number },
    { key: 'comissao_correctora', header: 'Com. Corretora', formatter: v => v as number },
    { key: 'comissao_cevama', header: 'Com. CEVAMA', formatter: v => v as number },
    { key: 'total_comissoes', header: 'Total Comissões', formatter: v => v as number },
    { key: 'data_maturidade', header: 'Vencimento' },
    { key: 'valor_nominal', header: 'Valor Nominal', formatter: v => v as number }
  ]

  /**
   * Exporta o portfolio para Excel
   * Usa import dinâmico para XLSX para evitar problemas de SSR
   */
  const exportPortfolio = async (visibleColumns?: string[]) => {
    // Verificar se estamos no cliente
    if (import.meta.server) {
      console.warn('Export só pode ser executado no cliente')
      return
    }

    const data = displayPortfolio.value

    if (!data || data.length === 0) {
      console.warn('Nenhum dado para exportar')
      return
    }

    // Import dinâmico do XLSX (apenas no cliente)
    const XLSX = await import('xlsx')

    // Gerar nome do arquivo com data
    const dateStr = format(selectedDate.value, 'yyyy-MM-dd')
    const timestamp = format(new Date(), 'HHmm')
    const filename = `portfolio_${dateStr}_${timestamp}.xlsx`

    // Criar folha de resumo
    const dateLabel = isHistoricalMode.value
      ? format(selectedDate.value, 'd \'de\' MMMM \'de\' yyyy', { locale: pt })
      : 'Hoje (Tempo Real)'

    const summaryData = [
      ['RESUMO DO PORTFÓLIO'],
      [''],
      ['Data de Referência:', dateLabel],
      [''],
      ['Variação do Dia:', formatCurrency(summary.value.variacao_dia)],
      ['Valor Investido:', formatCurrency(summary.value.valor_investido)],
      ['Valor de Mercado:', formatCurrency(summary.value.valor_mercado)],
      ['Potenciais Valias:', formatCurrency(summary.value.mais_valias_potenciais)],
      ['Valor de Mercado Líquido:', formatCurrency(summary.value.valor_mercado_liquido)],
      ['Potenciais Valias Líquidas:', formatCurrency(summary.value.mais_valias_liquidas)],
      [''],
      ['Total de Ativos:', summary.value.total_ativos],
      ['% Variação do Dia:', formatPercent(summary.value.perc_variacao_dia * 100)],
      ['% Retorno Total:', formatPercent(summary.value.perc_retorno_total * 100)],
      ['% Retorno Líquido:', formatPercent(summary.value.perc_retorno_liquido * 100)]
    ]

    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData)
    summarySheet['!cols'] = [{ wch: 30 }, { wch: 25 }]

    // Criar folha de dados do portfolio
    const columnsToExport = visibleColumns
      ? exportColumns.filter(col => visibleColumns.includes(col.key))
      : exportColumns

    const headers = columnsToExport.map(col => col.header)

    const rows = data.map((item) => {
      return columnsToExport.map((col) => {
        const value = item[col.key as keyof PortfolioItem]

        if (value === null || value === undefined) return '—'

        if (col.formatter) {
          return col.formatter(value)
        }

        if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
          try {
            const date = new Date(value)
            return date.toLocaleDateString('pt-PT')
          } catch {
            return value
          }
        }

        return value
      })
    })

    const portfolioSheet = XLSX.utils.aoa_to_sheet([headers, ...rows])

    const columnWidths = headers.map((_, i) => {
      const maxLength = Math.max(
        headers[i]?.length || 0,
        ...rows.map(row => String(row[i] || '').length)
      )
      return { wch: Math.min(maxLength + 2, 40) }
    })
    portfolioSheet['!cols'] = columnWidths

    // Criar workbook e adicionar folhas
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Resumo')
    XLSX.utils.book_append_sheet(wb, portfolioSheet, 'Portfólio')

    // Gerar arquivo e fazer download
    XLSX.writeFile(wb, filename)
  }

  return {
    exportPortfolio,
    exportColumns
  }
}
