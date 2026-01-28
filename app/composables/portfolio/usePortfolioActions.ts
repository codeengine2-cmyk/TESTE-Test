import { useSupabaseClient, useSupabaseUser } from '#imports'
import type { Database } from '~/types/database.types'

export const usePortfolioActions = () => {
  const supabase = useSupabaseClient<Database>()
  const user = useSupabaseUser()

  const registerAssetLiability = async (form: { type: string, description: string, amount: number }) => {
    // Fallback: em alguns casos o objeto pode ser um JWT payload onde 'sub' é o ID
    if (!user.value) {
      return { success: false, msg: 'Usuário não autenticado.' }
    }

    // Agora é seguro acessar user.value
    const userId = user.value.id || (user.value as Record<string, unknown>).sub as string

    if (!userId) {
      console.error('Usuário inválido (sem ID):', user.value)
      return { success: false, msg: 'Usuário não autenticado corretamente.' }
    }

    try {
      // 1. Tentar obter ID do Cliente associado ao Usuário (se existir)
      const { data: clientData } = await supabase
        .from('ti_clientes')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle()

      // 2. Chamar RPC f_inserir_posicao_financeira
      // Se não houver cliente associado, p_cliente_id vai como nulo
      const { data, error } = await supabase.rpc('f_inserir_posicao_financeira', {
        p_classe: form.type,
        p_cliente_id: (clientData?.id ?? null) as unknown as number,
        p_descricao: form.description,
        p_user_id: userId,
        p_valor: form.amount
      })

      if (error) {
        console.error('Erro no RPC:', error)
        return { success: false, msg: error.message }
      }

      // O retorno é um array [{ success: boolean, msg: string }]
      if (data && data.length > 0) {
        return data[0]
      }

      return { success: false, msg: 'Sem resposta do servidor.' }
    } catch (err) {
      console.error('Erro inesperado:', err)
      return { success: false, msg: 'Ocorreu um erro inesperado.' }
    }
  }

  const fetchFinancialPositions = async (clientId?: number | null) => {
    // Fallback: em alguns casos o objeto pode ser um JWT payload onde 'sub' é o ID
    if (!user.value) return []

    const userId = user.value.id || (user.value as Record<string, unknown>).sub as string

    if (!userId) {
      console.error('Usuário inválido (sem ID) ao buscar posições')
      return []
    }

    try {
      let query = supabase
        .from('ti_posicao_financeira')
        .select('*')
        .eq('user_id', userId)

      // Se clientId for fornecido (não nulo), filtrar por ele
      // Se for nulo, busca tudo do usuário (como antes)
      // Se for -1 (Minhas Contas), busca onde cliente_id user is null
      if (clientId !== undefined && clientId !== null) {
        if (clientId === -1) {
          query = query.is('cliente_id', null)
        } else {
          query = query.eq('cliente_id', clientId)
        }
      }

      const { data, error } = await query

      if (error) {
        console.error('Erro ao buscar posições financeiras:', error)
        return []
      }

      return data
    } catch (err) {
      console.error('Erro inesperado ao buscar posições:', err)
      return []
    }
  }

  const editFinancialPosition = async (form: {
    id: number
    classe: string
    descricao: string
    valor: number
  }) => {
    if (!user.value) {
      return { success: false, msg: 'Usuário não autenticado.' }
    }

    const userId = user.value.id || (user.value as Record<string, unknown>).sub as string

    if (!userId) {
      console.error('Usuário inválido (sem ID):', user.value)
      return { success: false, msg: 'Usuário não autenticado corretamente.' }
    }

    try {
      // Tentar obter ID do Cliente associado ao Usuário (se existir)
      const { data: clientData } = await supabase
        .from('ti_clientes')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle()

      // Chamar RPC f_editar_posicao_financeira
      const { data, error } = await supabase.rpc('f_editar_posicao_financeira', {
        p_id: form.id,
        p_classe: form.classe,
        p_cliente_id: (clientData?.id ?? null) as unknown as number,
        p_descricao: form.descricao,
        p_user_id: userId,
        p_valor: form.valor
      })

      if (error) {
        console.error('Erro no RPC editar:', error)
        return { success: false, msg: error.message }
      }

      // O retorno é um array [{ success: boolean, msg: string }]
      if (data && data.length > 0) {
        return data[0]
      }

      return { success: false, msg: 'Sem resposta do servidor.' }
    } catch (err) {
      console.error('Erro inesperado ao editar:', err)
      return { success: false, msg: 'Ocorreu um erro inesperado.' }
    }
  }

  /**
   * Deleta uma posição financeira pelo ID
   */
  const deleteFinancialPosition = async (positionId: number) => {
    if (!user.value) {
      return { success: false, msg: 'Usuário não autenticado.' }
    }

    try {
      const { data, error } = await supabase.rpc('f_deletar_posicao_financeira', {
        p_id: positionId
      })

      if (error) {
        console.error('Erro no RPC deletar:', error)
        return { success: false, msg: error.message }
      }

      // O retorno é um array [{ success: boolean, msg: string }]
      if (data && data.length > 0) {
        return data[0]
      }

      return { success: false, msg: 'Sem resposta do servidor.' }
    } catch (err) {
      console.error('Erro inesperado ao deletar:', err)
      return { success: false, msg: 'Ocorreu um erro inesperado.' }
    }
  }

  return {
    registerAssetLiability,
    fetchFinancialPositions,
    editFinancialPosition,
    deleteFinancialPosition
  }
}
