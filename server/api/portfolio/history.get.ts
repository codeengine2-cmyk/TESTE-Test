import { defineEventHandler, getQuery, createError } from 'h3'
import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'

type PortfolioHistoryPoint = {
  date: string // YYYY-MM-DD
  value: number | null
}

type Response = {
  points: PortfolioHistoryPoint[]
  source?: string
}

/**
 * GET /api/portfolio/history?start=YYYY-MM-DD&end=YYYY-MM-DD&clientId=123
 *
 * Returns daily aggregated portfolio market value (or similar) for charting.
 *
 * NOTE: This endpoint tries a set of known/likely sources (tables/views) because
 * the exact historical storage can vary by environment.
 */
export default defineEventHandler(async (event) => {
  const user = await serverSupabaseUser(event)
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Não autorizado' })
  }

  const query = getQuery(event)
  const start = String(query.start || '')
  const end = String(query.end || '')
  const clientIdRaw = query.clientId
  const clientId = clientIdRaw === undefined || clientIdRaw === null || clientIdRaw === ''
    ? null
    : Number(clientIdRaw)

  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) {
    throw createError({ statusCode: 400, statusMessage: 'Parâmetros start/end inválidos (use YYYY-MM-DD).' })
  }

  if (clientId !== null && Number.isNaN(clientId)) {
    throw createError({ statusCode: 400, statusMessage: 'Parâmetro clientId inválido.' })
  }

  // Use untyped client here because the historical source can vary by environment
  // and may not be present in the generated Database types.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = await serverSupabaseClient(event) as any

  const candidates: Array<{
    source: string
    dateCol: string
    valueCol: string
    clientCol?: string
  }> = [
    // Common naming patterns
    { source: 'v_ti_portfolio_historico_diario', dateCol: 'data', valueCol: 'valor_mercado' },
    { source: 'v_ti_portfolio_historico_diario', dateCol: 'data', valueCol: 'valor_mercado_total' },
    { source: 'v_ti_portfolio_historico_diario', dateCol: 'data', valueCol: 'vm_total' },
    { source: 'v_ti_historico_portfolio', dateCol: 'data', valueCol: 'valor_mercado' },
    { source: 'v_ti_historico_portfolio', dateCol: 'data', valueCol: 'valor_mercado_total' },
    { source: 'ti_historico_portfolio', dateCol: 'data', valueCol: 'valor_mercado' },
    { source: 'ti_historico_portfolio', dateCol: 'data', valueCol: 'valor_mercado_total' },
    { source: 'ti_historico_carteira', dateCol: 'data', valueCol: 'valor_mercado' },
    { source: 'ti_historico_carteira', dateCol: 'data', valueCol: 'valor_mercado_total' },
    // Sometimes column name is "data_registo"
    { source: 'v_ti_portfolio_historico_diario', dateCol: 'data_registo', valueCol: 'valor_mercado_total' },
    { source: 'v_ti_historico_portfolio', dateCol: 'data_registo', valueCol: 'valor_mercado_total' }
  ]

  for (const c of candidates) {
    const selectCols = `${c.dateCol},${c.valueCol}`
    let q = supabase
      .from(c.source)
      .select(selectCols)
      .gte(c.dateCol, start)
      .lte(c.dateCol, end)
      .order(c.dateCol, { ascending: true })

    // Optional client scoping if the relation supports it (best-effort)
    if (clientId !== null) {
      // Common naming patterns
      q = q.eq('cliente_id', clientId)
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (q as any)
    if (error) {
      continue
    }

    const points: PortfolioHistoryPoint[] = (data || []).map((row: Record<string, unknown>) => {
      const dateVal = row[c.dateCol]
      const valueVal = row[c.valueCol]
      return {
        date: typeof dateVal === 'string' ? dateVal.slice(0, 10) : String(dateVal ?? '').slice(0, 10),
        value: typeof valueVal === 'number' ? valueVal : (valueVal === null || valueVal === undefined ? null : Number(valueVal))
      }
    }).filter((p: PortfolioHistoryPoint) => /^\d{4}-\d{2}-\d{2}$/.test(p.date))

    return { points, source: c.source } satisfies Response
  }

  // Fallback: return empty rather than breaking UI
  return { points: [] } satisfies Response
})
