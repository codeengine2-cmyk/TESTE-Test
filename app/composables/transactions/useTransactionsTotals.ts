import type { Ref } from 'vue'
import type { TransactionDetail } from '~/types/shared/Transaction'

export const useTransactionsTotals = (transactions: Ref<TransactionDetail[]>) => {
  const totals = computed(() => {
    const data = transactions.value

    // Filtrar compras, vendas, dividendos e juros
    const compras = data.filter(t => t.tipo_transacao?.toLowerCase() === 'compra')
    const vendas = data.filter(t => t.tipo_transacao?.toLowerCase() === 'venda')
    const dividendos = data.filter(t => t.tipo_transacao?.toLowerCase() === 'pgto dividendos')
    const juros = data.filter((t) => {
      const type = t.tipo_transacao?.toLowerCase()
      return type === 'cupão' || type === 'cupao' || type === 'pgto juros'
    })

    // Calcular totais
    const totalCompras = compras.reduce((sum, t) => sum + (t.total_movimentar || 0), 0)
    const totalVendas = vendas.reduce((sum, t) => sum + (t.total_movimentar || 0), 0)
    const totalDividendos = dividendos.reduce((sum, t) => sum + (t.total_movimentar || 0), 0)
    const totalJuros = juros.reduce((sum, t) => sum + (t.total_movimentar || 0), 0)

    // Calcular margem de venda (soma de margem_venda das vendas)
    const totalMargemVenda = vendas.reduce((sum, t) => sum + (t.margem_venda || 0), 0)

    return {
      totalCompras,
      totalVendas,
      totalDividendos,
      totalJuros,
      totalMargemVenda,
      countCompras: compras.length,
      countVendas: vendas.length,
      countDividendos: dividendos.length,
      countJuros: juros.length,
      count: data.length
    }
  })

  return {
    totals
  }
}
