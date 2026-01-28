/**
 * Tipos para as APIs de cálculos do servidor
 * Migração de cálculos de comissões, juros corridos e portfólio para o servidor
 *
 * Este arquivo define todas as interfaces para requests e responses das APIs:
 * - GET /api/exchange-rate - Taxa de câmbio
 * - GET /api/broker-pricing - Preçário da corretora
 * - POST /api/calculations/accrued-interest - Juros corridos
 * - POST /api/calculations/commissions - Comissões
 * - POST /api/calculations/portfolio - Cálculos de portfólio em tempo real
 */

import type { BrokerPricingWithRelations, Mercado } from '~/types/shared/BrokerPricing'
import type { PortfolioItem } from '~/types/shared/PortfolioItem'

// ============================================================================
// Tipos Comuns
// ============================================================================

/**
 * Tipo de transação suportado
 */
export type TipoTransacao = 'compra' | 'venda'

/**
 * Periodicidade de cupões suportada
 */
export type Periodicidade = 'anual' | 'semestral' | 'trimestral' | 'quadrimestral' | 'mensal' | 'bimensal'

/**
 * Tipos de ativos que requerem cálculo de juros corridos
 */
export const TIPOS_COM_JUROS_CORRIDOS = [
  'OT-ME',
  'OT-TX',
  'OT-TV',
  'OT-NR',
  'Obrigações Corporativas'
] as const

export type TipoAtivoComJuros = typeof TIPOS_COM_JUROS_CORRIDOS[number]

/**
 * Taxa de IVA aplicada sobre comissões (14%)
 */
export const IVA_RATE = 0.14

/**
 * Estrutura de comissões calculadas
 */
export interface Commissions {
  correctora: number
  cevama: number
  bodiva: number
  total: number
}

/**
 * Taxas de comissão (percentuais)
 */
export interface CommissionRates {
  correctora: number
  cevama: number
  bodiva: number
}

/**
 * Datas de cupão calculadas
 */
export interface CouponDates {
  previousCoupon: string | null
  nextCoupon: string | null
}

// ============================================================================
// API: Taxa de Câmbio (GET /api/exchange-rate)
// REQ-3: API de Taxa de Câmbio
// ============================================================================

/**
 * Parâmetros de query para busca de taxa de câmbio
 * @example GET /api/exchange-rate?moedaId=2&date=2024-01-15
 */
export interface ExchangeRateQuery {
  /** ID da moeda no banco de dados */
  moedaId: number
  /** Data de referência para busca da taxa (ISO date string YYYY-MM-DD) */
  date: string
}

/**
 * Resposta da API de taxa de câmbio
 * Retorna a taxa de conversão mais recente até a data especificada
 */
export interface ExchangeRateResponse {
  /** Taxa de conversão para AOA (null se não encontrada) */
  rate: number | null
}

// ============================================================================
// API: Preçário da Corretora (GET /api/broker-pricing)
// REQ-4: API de Preçário
// ============================================================================

/**
 * Parâmetros de query para busca de preçário
 * @example GET /api/broker-pricing?correctoraId=1&tipoTransacao=compra&tipoAtivoNome=OT-NR&mercado=secundário
 */
export interface BrokerPricingQuery {
  /** ID da corretora */
  correctoraId: number
  /** Tipo de transação (compra/venda) */
  tipoTransacao: TipoTransacao
  /** Nome do tipo de ativo (ex: 'OT-NR', 'Ações') */
  tipoAtivoNome: string
  /** Mercado da transação (primário/secundário) */
  mercado: Mercado
}

/**
 * Resposta da API de preçário
 * Retorna taxas e limites de comissão para a combinação especificada
 */
export interface BrokerPricingResponse {
  /** Preçário completo com relações (null se não encontrado) */
  pricing: BrokerPricingWithRelations | null
}

// ============================================================================
// API: Juros Corridos (POST /api/calculations/accrued-interest)
// REQ-2: API de Cálculo de Juros Corridos
// ============================================================================

/**
 * Request body para cálculo de juros corridos
 * @example POST /api/calculations/accrued-interest
 * {
 *   "assetId": 123,
 *   "settlementDate": "2024-01-15",
 *   "quantity": 100
 * }
 */
export interface AccruedInterestRequest {
  /** ID do ativo */
  assetId: number
  /** Data de liquidação (ISO date string YYYY-MM-DD) */
  settlementDate: string
  /** Quantidade de títulos */
  quantity: number
}

/**
 * Resposta da API de juros corridos
 * Calcula juros corridos brutos, IAC e líquidos baseado na fórmula:
 * ((taxa_cupao * valor_nominal / frequencia) / dias_entre_cupoes) * dias_desde_ultimo_cupao * quantidade
 */
export interface AccruedInterestResponse {
  /** Juros corridos brutos calculados */
  accruedInterest: number | null
  /** Imposto sobre Acréscimo de Capital (calculado pela função PostgreSQL fn_get_taxa_iac com lógica temporal) */
  iac: number | null
  /** Juros corridos líquidos (brutos - IAC) */
  netAccruedInterest: number | null
  /** Datas de cupão calculadas */
  couponDates: CouponDates
  /** Indica se o tipo de ativo requer cálculo de juros */
  requiresAccruedInterest: boolean
  /** Dias corridos desde o último cupão */
  daysSinceLastCoupon?: number
  /** Dias entre cupões */
  daysBetweenCoupons?: number
}

// ============================================================================
// API: Comissões (POST /api/calculations/commissions)
// REQ-1: API de Cálculo de Comissões
// ============================================================================

/**
 * Request body para cálculo de comissões
 * @example POST /api/calculations/commissions
 * {
 *   "custodyAccountId": 1,
 *   "transactionType": "compra",
 *   "assetId": 123,
 *   "assetTypeNome": "OT-NR",
 *   "market": "secundário",
 *   "quantity": 100,
 *   "price": 98.5,
 *   "netAccruedInterest": 1500.00,
 *   "settlementDate": "2024-01-15"
 * }
 */
export interface CommissionsRequest {
  /** ID da conta de custódia (usado para obter correctora_id) */
  custodyAccountId: number
  /** Tipo de transação (compra/venda) */
  transactionType: TipoTransacao
  /** ID do ativo */
  assetId: number
  /** Nome do tipo de ativo (ex: 'OT-NR', 'Ações') */
  assetTypeNome: string
  /** Mercado da transação (primário/secundário) */
  market: Mercado
  /** Quantidade de títulos/ações */
  quantity: number
  /** Preço unitário (percentual para renda fixa, valor absoluto para ações) */
  price: number
  /** Juros corridos líquidos (opcional, para renda fixa) */
  netAccruedInterest?: number
  /** Data de liquidação (ISO date string YYYY-MM-DD) */
  settlementDate: string
}

/**
 * Resposta da API de comissões
 * Calcula comissões da corretora, CEVAMA e BODIVA com limites min/max
 * Aplica IVA (14%) sobre o total de comissões
 */
export interface CommissionsResponse {
  /** Comissões calculadas em valores absolutos (AOA) */
  commissions: Commissions
  /** Taxas de comissão aplicadas (percentuais decimais, ex: 0.001 = 0.1%) */
  commissionRates: CommissionRates
  /** IVA calculado (14% sobre total de comissões) */
  iva: number
  /** Total de comissões + IVA */
  totalWithIva: number
  /** Total da operação (compra: valor + comissões, venda: valor - comissões) */
  operationTotal: number
  /** Valor base da transação em AOA (quantidade * preço * valor_nominal para renda fixa) */
  transactionValue: number
  /** Taxa de câmbio aplicada (1 para AOA, valor da taxa para outras moedas) */
  exchangeRate: number
  /** Valor nominal do ativo (para renda fixa) */
  valorNominal?: number
}

// ============================================================================
// API: Cálculos de Portfólio (POST /api/calculations/portfolio)
// REQ-5: API de Cálculos de Portfólio
// ============================================================================

/**
 * Request body para cálculos de portfólio em tempo real
 * @example POST /api/calculations/portfolio
 * {
 *   "items": [...],
 *   "secondsElapsed": 3600,
 *   "exchangeRates": { "USD": 850.5 }
 * }
 */
export interface PortfolioCalculationsRequest {
  /** Itens do portfólio para calcular */
  items: PortfolioItem[]
  /** Segundos decorridos desde o cálculo base (snapshot do banco) */
  secondsElapsed: number
  /** Taxas de câmbio por código de moeda (ex: { 'USD': 850.5 }) */
  exchangeRates: Record<string, number>
}

/**
 * Item do portfólio com valores calculados em tempo real
 * Estende PortfolioItem com campos calculados atualizados
 */
export interface PortfolioCalculatedItem extends PortfolioItem {
  /** Juros corridos brutos atualizados (inicial + incremento por segundo * segundos) */
  juros_corridos_brutos: number
  /** Juros corridos líquidos atualizados */
  juros_corridos_liquidos: number
  /** Valor de mercado atual com incremento de juros */
  vm_atual: number
  /** Variação do VM em relação ao dia anterior */
  variacao_vm: number
  /** Comissão BODIVA calculada para venda total */
  comissao_bodiva: number
  /** Comissão da corretora calculada para venda total */
  comissao_correctora: number
  /** Comissão CEVAMA calculada para venda total */
  comissao_cevama: number
  /** Total de comissões (BODIVA + corretora + CEVAMA) */
  total_comissoes: number
  /** Valor de mercado líquido (VM - total comissões) */
  vm_liquido: number
  /** Mais/menos valias líquidas (VM líquido - valor investido) */
  valias_liquidas: number
  /** Mais/menos valias brutas (VM atual - valor investido) */
  mais_menos_valias: number
}

/**
 * Resposta da API de cálculos de portfólio
 */
export interface PortfolioCalculationsResponse {
  /** Itens do portfólio com valores calculados */
  items: PortfolioCalculatedItem[]
  /** Timestamp ISO do cálculo */
  calculatedAt: string
}

// ============================================================================
// Tipos de Erro
// ============================================================================

/**
 * Estrutura de erro padrão das APIs
 * Compatível com createError() do Nuxt/H3
 */
export interface ApiError {
  /** Código HTTP do erro */
  statusCode: number
  /** Mensagem de erro legível */
  message: string
  /** Dados adicionais do erro (opcional) */
  data?: unknown
}

/**
 * Códigos de erro específicos das APIs de cálculo
 */
export const API_ERROR_CODES = {
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  VALIDATION_ERROR: 400,
  INTERNAL_ERROR: 500
} as const

// ============================================================================
// Tipos Auxiliares para Utilitários do Servidor
// ============================================================================

/**
 * Parâmetros para cálculo de juros corridos (uso interno no servidor)
 */
export interface AccruedInterestParams {
  /** Taxa de cupão anual (decimal, ex: 0.07 = 7%) */
  taxaCupao: number
  /** Valor nominal do título */
  valorNominal: number
  /** Periodicidade do cupão (anual, semestral, etc.) */
  periodicidade: string
  /** Data do cupão anterior */
  previousCoupon: Date
  /** Data do próximo cupão */
  nextCoupon: Date
  /** Data de liquidação da transação */
  settlementDate: Date
  /** Quantidade de títulos */
  quantity: number
}

/**
 * Dados do ativo necessários para cálculo de juros corridos
 * Obtidos da tabela ti_ativos com joins
 */
export interface AssetAccruedInterestData {
  /** Taxa de cupão anual */
  taxa_cupao: number | null
  /** Valor nominal do título */
  valor_nominal: number | null
  /** Periodicidade do cupão */
  periodicidade: string | null
  /** Data de maturidade do título */
  data_maturidade: string | null
  /** Maturidade em anos (para cálculo do IAC) */
  maturidade_em_anos: number | null
  /** Nome do tipo de ativo (para verificar se requer juros) */
  tipo_nome: string | null
}

/**
 * Dados do ativo necessários para cálculo de comissões
 * Obtidos da tabela ti_ativos com joins
 */
export interface AssetCommissionData {
  /** ID da moeda do ativo */
  moeda_id: number | null
  /** Valor nominal (para renda fixa) */
  valor_nominal: number | null
  /** Nome do tipo de ativo */
  tipo_nome: string | null
}

/**
 * Dados da conta de custódia necessários para cálculo
 * Obtidos da tabela ti_contas_custodia
 */
export interface CustodyAccountData {
  /** ID da corretora associada à conta */
  correctora_id: number
}

// ============================================================================
// Tipos para Cálculos de Cupões (uso interno no servidor)
// ============================================================================

/**
 * Mapeamento de periodicidade para frequência anual
 */
export const FREQUENCY_MAP: Record<string, number> = {
  anual: 1,
  semestral: 2,
  trimestral: 4,
  quadrimestral: 3,
  mensal: 12,
  bimensal: 6
}

/**
 * Resultado do cálculo de datas de cupão
 */
export interface CouponDatesResult {
  /** Data do cupão anterior à liquidação */
  previousCoupon: Date | null
  /** Data do próximo cupão após a liquidação */
  nextCoupon: Date | null
}

// ============================================================================
// Tipos para Validação de Requests
// ============================================================================

/**
 * Resultado de validação de request
 */
export interface ValidationResult {
  /** Se a validação passou */
  valid: boolean
  /** Mensagem de erro (se inválido) */
  error?: string
  /** Campo que falhou na validação */
  field?: string
}
