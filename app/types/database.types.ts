export type Json
  = | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '13.0.5'
  }
  public: {
    Tables: {
      ti_ativos: {
        Row: {
          codigo_cfi: string | null
          codigo_negociacao: string
          codigo_negociacao_norm: string | null
          created_at: string
          data_emissao: string | null
          data_maturidade: string | null
          entidade: string | null
          id: number
          imagem_ativo: string | null
          is_ativo: boolean | null
          is_negociavel: boolean
          isin: string
          moeda: number | null
          nome_ativo_calc: string | null
          nome_ativo_norm: string | null
          periodicidade_cupao: string | null
          quantidade: number | null
          sector: string | null
          taxa_cupao: number | null
          tipo_id: number
          valor_emissao: number | null
          valor_nominal: number | null
        }
        Insert: {
          codigo_cfi?: string | null
          codigo_negociacao: string
          codigo_negociacao_norm?: string | null
          created_at?: string
          data_emissao?: string | null
          data_maturidade?: string | null
          entidade?: string | null
          id?: number
          imagem_ativo?: string | null
          is_ativo?: boolean | null
          is_negociavel?: boolean
          isin: string
          moeda?: number | null
          nome_ativo_calc?: string | null
          nome_ativo_norm?: string | null
          periodicidade_cupao?: string | null
          quantidade?: number | null
          sector?: string | null
          taxa_cupao?: number | null
          tipo_id: number
          valor_emissao?: number | null
          valor_nominal?: number | null
        }
        Update: {
          codigo_cfi?: string | null
          codigo_negociacao?: string
          codigo_negociacao_norm?: string | null
          created_at?: string
          data_emissao?: string | null
          data_maturidade?: string | null
          entidade?: string | null
          id?: number
          imagem_ativo?: string | null
          is_ativo?: boolean | null
          is_negociavel?: boolean
          isin?: string
          moeda?: number | null
          nome_ativo_calc?: string | null
          nome_ativo_norm?: string | null
          periodicidade_cupao?: string | null
          quantidade?: number | null
          sector?: string | null
          taxa_cupao?: number | null
          tipo_id?: number
          valor_emissao?: number | null
          valor_nominal?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'ti_ativos_moeda_fkey'
            columns: ['moeda']
            isOneToOne: false
            referencedRelation: 'ti_moedas'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_ativos_tipo_id_fkey'
            columns: ['tipo_id']
            isOneToOne: false
            referencedRelation: 'ti_tipologia_ativos'
            referencedColumns: ['id']
          }
        ]
      }
      ti_calendario_cupoes: {
        Row: {
          ativo_id: number
          cambio_referencia: number | null
          created_at: string
          data_pagamento: string
          data_record: string
          id: number
          moeda_indexante_id: number | null
          observacoes: string | null
          origem: string
          taxa_cupao: number
          usa_cambio: boolean
          valor_nominal_base: number
          versao_regra: string | null
        }
        Insert: {
          ativo_id: number
          cambio_referencia?: number | null
          created_at?: string
          data_pagamento: string
          data_record: string
          id?: number
          moeda_indexante_id?: number | null
          observacoes?: string | null
          origem?: string
          taxa_cupao?: number
          usa_cambio?: boolean
          valor_nominal_base?: number
          versao_regra?: string | null
        }
        Update: {
          ativo_id?: number
          cambio_referencia?: number | null
          created_at?: string
          data_pagamento?: string
          data_record?: string
          id?: number
          moeda_indexante_id?: number | null
          observacoes?: string | null
          origem?: string
          taxa_cupao?: number
          usa_cambio?: boolean
          valor_nominal_base?: number
          versao_regra?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'ti_calendario_cupoes_ativo_id_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'ti_ativos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_calendario_cupoes_ativo_id_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'v_ti_ativos_resumo'
            referencedColumns: ['ativo_id']
          },
          {
            foreignKeyName: 'ti_calendario_cupoes_ativo_id_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'v_ti_transacoes_detalhe'
            referencedColumns: ['ativo_id']
          },
          {
            foreignKeyName: 'ti_calendario_cupoes_moeda_indexante_fkey'
            columns: ['moeda_indexante_id']
            isOneToOne: false
            referencedRelation: 'ti_moedas'
            referencedColumns: ['id']
          }
        ]
      }
      ti_calendario_dividendos: {
        Row: {
          ativo_id: number | null
          created_at: string
          data_declaracao: string | null
          data_pagamento: string | null
          data_referencia: string | null
          data_registo_relevante: string | null
          id: number
          valor_acao: number | null
        }
        Insert: {
          ativo_id?: number | null
          created_at?: string
          data_declaracao?: string | null
          data_pagamento?: string | null
          data_referencia?: string | null
          data_registo_relevante?: string | null
          id?: number
          valor_acao?: number | null
        }
        Update: {
          ativo_id?: number | null
          created_at?: string
          data_declaracao?: string | null
          data_pagamento?: string | null
          data_referencia?: string | null
          data_registo_relevante?: string | null
          id?: number
          valor_acao?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'ti_calendario_dividendos_ativo_id_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'ti_ativos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_calendario_dividendos_ativo_id_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'v_ti_ativos_resumo'
            referencedColumns: ['ativo_id']
          },
          {
            foreignKeyName: 'ti_calendario_dividendos_ativo_id_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'v_ti_transacoes_detalhe'
            referencedColumns: ['ativo_id']
          }
        ]
      }
      ti_clientes: {
        Row: {
          created_at: string
          documento: string | null
          email: string | null
          gestor_id: string
          id: number
          nome: string
          observacoes: string | null
          telefone: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          documento?: string | null
          email?: string | null
          gestor_id: string
          id?: number
          nome: string
          observacoes?: string | null
          telefone?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          documento?: string | null
          email?: string | null
          gestor_id?: string
          id?: number
          nome?: string
          observacoes?: string | null
          telefone?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      ti_conta_custodia: {
        Row: {
          cliente_id: number | null
          conta: string
          correctora_id: number
          created_at: string
          descricao: string | null
          id: number
          user_id: string | null
        }
        Insert: {
          cliente_id?: number | null
          conta: string
          correctora_id: number
          created_at?: string
          descricao?: string | null
          id?: number
          user_id?: string | null
        }
        Update: {
          cliente_id?: number | null
          conta?: string
          correctora_id?: number
          created_at?: string
          descricao?: string | null
          id?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'ti_conta_custodia_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'ti_clientes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_conta_custodia_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'v_ti_transacoes_detalhe'
            referencedColumns: ['cliente_id']
          },
          {
            foreignKeyName: 'ti_conta_custodia_correctora_id_fkey'
            columns: ['correctora_id']
            isOneToOne: false
            referencedRelation: 'ti_correctoras'
            referencedColumns: ['id']
          }
        ]
      }
      ti_conta_custodia_acessos: {
        Row: {
          conta_custodia_id: number
          created_at: string
          id: number
          tipo_acesso: Database['public']['Enums']['ti_tipo_acesso_conta']
          user_id: string
        }
        Insert: {
          conta_custodia_id: number
          created_at?: string
          id?: number
          tipo_acesso?: Database['public']['Enums']['ti_tipo_acesso_conta']
          user_id: string
        }
        Update: {
          conta_custodia_id?: number
          created_at?: string
          id?: number
          tipo_acesso?: Database['public']['Enums']['ti_tipo_acesso_conta']
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'ti_conta_custodia_acessos_conta_fkey'
            columns: ['conta_custodia_id']
            isOneToOne: false
            referencedRelation: 'ti_conta_custodia'
            referencedColumns: ['id']
          }
        ]
      }
      ti_correctoras: {
        Row: {
          descrição: string | null
          id: number
          nome: string
          website: string | null
        }
        Insert: {
          descrição?: string | null
          id?: number
          nome: string
          website?: string | null
        }
        Update: {
          descrição?: string | null
          id?: number
          nome?: string
          website?: string | null
        }
        Relationships: []
      }
      ti_cupoes_posicoes: {
        Row: {
          ativo_id: number
          calculado_em: string
          calendario_cupoes_id: number
          conta_custodia_id: number
          created_at: string
          data_record: string
          id: number
          quantidade_elegivel: number
          versao_regra: string
        }
        Insert: {
          ativo_id: number
          calculado_em?: string
          calendario_cupoes_id: number
          conta_custodia_id: number
          created_at?: string
          data_record: string
          id?: number
          quantidade_elegivel: number
          versao_regra?: string
        }
        Update: {
          ativo_id?: number
          calculado_em?: string
          calendario_cupoes_id?: number
          conta_custodia_id?: number
          created_at?: string
          data_record?: string
          id?: number
          quantidade_elegivel?: number
          versao_regra?: string
        }
        Relationships: [
          {
            foreignKeyName: 'ti_cupoes_posicoes_ativo_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'ti_ativos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_cupoes_posicoes_ativo_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'v_ti_ativos_resumo'
            referencedColumns: ['ativo_id']
          },
          {
            foreignKeyName: 'ti_cupoes_posicoes_ativo_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'v_ti_transacoes_detalhe'
            referencedColumns: ['ativo_id']
          },
          {
            foreignKeyName: 'ti_cupoes_posicoes_cal_cupoes_fkey'
            columns: ['calendario_cupoes_id']
            isOneToOne: false
            referencedRelation: 'ti_calendario_cupoes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_cupoes_posicoes_conta_fkey'
            columns: ['conta_custodia_id']
            isOneToOne: false
            referencedRelation: 'ti_conta_custodia'
            referencedColumns: ['id']
          }
        ]
      }
      ti_dados_mercado: {
        Row: {
          ativo_id: number | null
          cotacao: number
          created_at: string
          data: string
          id: number
          montante: number | null
          numero_negocios: number | null
          quantidade: number | null
          variacao: number | null
        }
        Insert: {
          ativo_id?: number | null
          cotacao?: number
          created_at?: string
          data: string
          id?: number
          montante?: number | null
          numero_negocios?: number | null
          quantidade?: number | null
          variacao?: number | null
        }
        Update: {
          ativo_id?: number | null
          cotacao?: number
          created_at?: string
          data?: string
          id?: number
          montante?: number | null
          numero_negocios?: number | null
          quantidade?: number | null
          variacao?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'ti_dados_mercado_ativo_id_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'ti_ativos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_dados_mercado_ativo_id_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'v_ti_ativos_resumo'
            referencedColumns: ['ativo_id']
          },
          {
            foreignKeyName: 'ti_dados_mercado_ativo_id_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'v_ti_transacoes_detalhe'
            referencedColumns: ['ativo_id']
          }
        ]
      }
      ti_feriados_mercado: {
        Row: {
          criado_em: string
          data: string
          descricao: string | null
          id: number
          mercado: Database['public']['Enums']['ti_mercado']
        }
        Insert: {
          criado_em?: string
          data: string
          descricao?: string | null
          id?: number
          mercado?: Database['public']['Enums']['ti_mercado']
        }
        Update: {
          criado_em?: string
          data?: string
          descricao?: string | null
          id?: number
          mercado?: Database['public']['Enums']['ti_mercado']
        }
        Relationships: []
      }
      ti_global_history: {
        Row: {
          created_at: string | null
          data_referencia: string
          fluxo_liquido: number | null
          id: number
          integration_name: string
          lucro_por_segundo: number | null
          lucro_total: number | null
          saldo_atual: number | null
          total_investido: number | null
          total_retirado: number | null
          variacao_patrimonial: number | null
        }
        Insert: {
          created_at?: string | null
          data_referencia?: string
          fluxo_liquido?: number | null
          id?: number
          integration_name: string
          lucro_por_segundo?: number | null
          lucro_total?: number | null
          saldo_atual?: number | null
          total_investido?: number | null
          total_retirado?: number | null
          variacao_patrimonial?: number | null
        }
        Update: {
          created_at?: string | null
          data_referencia?: string
          fluxo_liquido?: number | null
          id?: number
          integration_name?: string
          lucro_por_segundo?: number | null
          lucro_total?: number | null
          saldo_atual?: number | null
          total_investido?: number | null
          total_retirado?: number | null
          variacao_patrimonial?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'fk_global_history_source'
            columns: ['integration_name']
            isOneToOne: false
            referencedRelation: 'ti_global_integration_data'
            referencedColumns: ['integration_name']
          }
        ]
      }
      ti_global_integration_data: {
        Row: {
          fluxo_liquido: number | null
          integration_name: string
          last_updated: string | null
          lucro_por_segundo: number | null
          lucro_total: number | null
          saldo_atual: number | null
          total_investido: number | null
          total_retirado: number | null
          variacao_patrimonial: number | null
        }
        Insert: {
          fluxo_liquido?: number | null
          integration_name: string
          last_updated?: string | null
          lucro_por_segundo?: number | null
          lucro_total?: number | null
          saldo_atual?: number | null
          total_investido?: number | null
          total_retirado?: number | null
          variacao_patrimonial?: number | null
        }
        Update: {
          fluxo_liquido?: number | null
          integration_name?: string
          last_updated?: string | null
          lucro_por_segundo?: number | null
          lucro_total?: number | null
          saldo_atual?: number | null
          total_investido?: number | null
          total_retirado?: number | null
          variacao_patrimonial?: number | null
        }
        Relationships: []
      }
      ti_historico_cambio: {
        Row: {
          data_registo: string
          id: number
          moeda_id: number
          taxa_conversao: number
        }
        Insert: {
          data_registo: string
          id?: number
          moeda_id: number
          taxa_conversao: number
        }
        Update: {
          data_registo?: string
          id?: number
          moeda_id?: number
          taxa_conversao?: number
        }
        Relationships: [
          {
            foreignKeyName: 'fk_moeda'
            columns: ['moeda_id']
            isOneToOne: false
            referencedRelation: 'ti_moedas'
            referencedColumns: ['id']
          }
        ]
      }
      ti_livro_ordens: {
        Row: {
          id: number
          ativo_id: number | null
          isin: string | null
          data_oferta: string | null
          ultima_cotacao: number | null
          vnua_dividendos: number | null
          qtd_compra: number | null
          preco_compra: number | null
          yield_compra: number | null
          qtd_venda: number | null
          preco_venda: number | null
          yield_venda: number | null
          data_atualizacao: string | null
          ranking: number | null
        }
        Insert: {
          id?: number
          ativo_id?: number | null
          isin?: string | null
          data_oferta?: string | null
          ultima_cotacao?: number | null
          vnua_dividendos?: number | null
          qtd_compra?: number | null
          preco_compra?: number | null
          yield_compra?: number | null
          qtd_venda?: number | null
          preco_venda?: number | null
          yield_venda?: number | null
          data_atualizacao?: string | null
          ranking?: number | null
        }
        Update: {
          id?: number
          ativo_id?: number | null
          isin?: string | null
          data_oferta?: string | null
          ultima_cotacao?: number | null
          vnua_dividendos?: number | null
          qtd_compra?: number | null
          preco_compra?: number | null
          yield_compra?: number | null
          qtd_venda?: number | null
          preco_venda?: number | null
          yield_venda?: number | null
          data_atualizacao?: string | null
          ranking?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'ti_livro_ordens_ativo_id_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'ti_ativos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_livro_ordens_ativo_id_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'v_ti_ativos_resumo'
            referencedColumns: ['ativo_id']
          },
          {
            foreignKeyName: 'ti_livro_ordens_ativo_id_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'v_ti_transacoes_detalhe'
            referencedColumns: ['ativo_id']
          }
        ]
      }
      ti_moedas: {
        Row: {
          codigo: string | null
          id: number
          moeda: string | null
        }
        Insert: {
          codigo?: string | null
          id?: number
          moeda?: string | null
        }
        Update: {
          codigo?: string | null
          id?: number
          moeda?: string | null
        }
        Relationships: []
      }
      ti_perfis: {
        Row: {
          criado_em: string
          email: string
          foto: string | null
          id: string
          nome: string
          papel: Database['public']['Enums']['ti_papel_enum']
          telefone: string | null
        }
        Insert: {
          criado_em?: string
          email: string
          foto?: string | null
          id: string
          nome: string
          papel?: Database['public']['Enums']['ti_papel_enum']
          telefone?: string | null
        }
        Update: {
          criado_em?: string
          email?: string
          foto?: string | null
          id?: string
          nome?: string
          papel?: Database['public']['Enums']['ti_papel_enum']
          telefone?: string | null
        }
        Relationships: []
      }
      ti_posicao_financeira: {
        Row: {
          classe: string
          cliente_id: number | null
          created_at: string
          descricao: string
          id: number
          user_id: string | null
          valor: number
        }
        Insert: {
          classe?: string
          cliente_id?: number | null
          created_at?: string
          descricao: string
          id?: number
          user_id?: string | null
          valor?: number
        }
        Update: {
          classe?: string
          cliente_id?: number | null
          created_at?: string
          descricao?: string
          id?: number
          user_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: 'ti_posicao_financeira_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'ti_clientes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_posicao_financeira_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'v_ti_transacoes_detalhe'
            referencedColumns: ['cliente_id']
          }
        ]
      }
      ti_precario_correctora: {
        Row: {
          atualizado_por: string | null
          bodiva_base: number | null
          bodiva_max: number | null
          bodiva_min: number | null
          cevama_base: number | null
          cevama_max: number | null
          cevama_min: number | null
          correctora_base: number | null
          correctora_id: number
          correctora_max: number | null
          correctora_min: number | null
          id: number
          link_precario: string | null
          mercado: Database['public']['Enums']['ti_mercado']
          tipo_ativo_id: number
          tipo_transacao_id: number
          ultima_atualizacao: string | null
        }
        Insert: {
          atualizado_por?: string | null
          bodiva_base?: number | null
          bodiva_max?: number | null
          bodiva_min?: number | null
          cevama_base?: number | null
          cevama_max?: number | null
          cevama_min?: number | null
          correctora_base?: number | null
          correctora_id: number
          correctora_max?: number | null
          correctora_min?: number | null
          id?: number
          link_precario?: string | null
          mercado?: Database['public']['Enums']['ti_mercado']
          tipo_ativo_id: number
          tipo_transacao_id: number
          ultima_atualizacao?: string | null
        }
        Update: {
          atualizado_por?: string | null
          bodiva_base?: number | null
          bodiva_max?: number | null
          bodiva_min?: number | null
          cevama_base?: number | null
          cevama_max?: number | null
          cevama_min?: number | null
          correctora_base?: number | null
          correctora_id?: number
          correctora_max?: number | null
          correctora_min?: number | null
          id?: number
          link_precario?: string | null
          mercado?: Database['public']['Enums']['ti_mercado']
          tipo_ativo_id?: number
          tipo_transacao_id?: number
          ultima_atualizacao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'ti_precario_correctora_correctora_id_fkey'
            columns: ['correctora_id']
            isOneToOne: false
            referencedRelation: 'ti_correctoras'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_precario_correctora_tipo_ativo_id_fkey'
            columns: ['tipo_ativo_id']
            isOneToOne: false
            referencedRelation: 'ti_tipologia_ativos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_precario_correctora_tipo_transacao_id_fkey'
            columns: ['tipo_transacao_id']
            isOneToOne: false
            referencedRelation: 'ti_tipo_transacoes'
            referencedColumns: ['id']
          }
        ]
      }
      ti_tipo_transacoes: {
        Row: {
          id: number
          nome: string | null
        }
        Insert: {
          id?: number
          nome?: string | null
        }
        Update: {
          id?: number
          nome?: string | null
        }
        Relationships: []
      }
      ti_tipologia_ativos: {
        Row: {
          descrição: string | null
          id: number
          nome: string
        }
        Insert: {
          descrição?: string | null
          id?: number
          nome: string
        }
        Update: {
          descrição?: string | null
          id?: number
          nome?: string
        }
        Relationships: []
      }
      ti_transacoes: {
        Row: {
          ativo_id: number
          bloqueado: boolean
          calendario_cupoes_id: number | null
          calendario_dividendo_id: number | null
          comissao_bodiva: number | null
          comissao_cevama: number | null
          comissao_correctora: number | null
          conta_custodia_id: number
          created_at: string
          data_liquidacao: string | null
          iac: number | null
          id: number
          iva: number | null
          juros_corridos_brutos: number | null
          juros_corridos_liquidos: number | null
          mercado: Database['public']['Enums']['ti_mercado']
          origem: string
          preco: number | null
          quantidade: number | null
          tipo_transacao_id: number
          total_movimentar: number | null
          preco_medio: number | null
          custo_compra: number | null
          margem_venda: number | null
          preco_medio_dirty: number | null
          custo_compra_dirty: number | null
        }
        Insert: {
          ativo_id: number
          bloqueado?: boolean
          calendario_cupoes_id?: number | null
          calendario_dividendo_id?: number | null
          comissao_bodiva?: number | null
          comissao_cevama?: number | null
          comissao_correctora?: number | null
          conta_custodia_id: number
          created_at?: string
          data_liquidacao?: string | null
          iac?: number | null
          id?: number
          iva?: number | null
          juros_corridos_brutos?: number | null
          juros_corridos_liquidos?: number | null
          mercado?: Database['public']['Enums']['ti_mercado']
          origem?: string
          preco?: number | null
          quantidade?: number | null
          tipo_transacao_id: number
          total_movimentar?: number | null
          preco_medio?: number | null
          custo_compra?: number | null
          margem_venda?: number | null
          preco_medio_dirty?: number | null
          custo_compra_dirty?: number | null
        }
        Update: {
          ativo_id?: number
          bloqueado?: boolean
          calendario_cupoes_id?: number | null
          calendario_dividendo_id?: number | null
          comissao_bodiva?: number | null
          comissao_cevama?: number | null
          comissao_correctora?: number | null
          conta_custodia_id?: number
          created_at?: string
          data_liquidacao?: string | null
          iac?: number | null
          id?: number
          iva?: number | null
          juros_corridos_brutos?: number | null
          juros_corridos_liquidos?: number | null
          mercado?: Database['public']['Enums']['ti_mercado']
          origem?: string
          preco?: number | null
          quantidade?: number | null
          tipo_transacao_id?: number
          total_movimentar?: number | null
          preco_medio?: number | null
          custo_compra?: number | null
          margem_venda?: number | null
          preco_medio_dirty?: number | null
          custo_compra_dirty?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'ti_transacoes_ativo_id_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'ti_ativos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_transacoes_ativo_id_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'v_ti_ativos_resumo'
            referencedColumns: ['ativo_id']
          },
          {
            foreignKeyName: 'ti_transacoes_ativo_id_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'v_ti_transacoes_detalhe'
            referencedColumns: ['ativo_id']
          },
          {
            foreignKeyName: 'ti_transacoes_calendario_cupoes_fkey'
            columns: ['calendario_cupoes_id']
            isOneToOne: false
            referencedRelation: 'ti_calendario_cupoes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_transacoes_calendario_dividendo_fkey'
            columns: ['calendario_dividendo_id']
            isOneToOne: false
            referencedRelation: 'ti_calendario_dividendos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_transacoes_conta_custodia_id_fkey'
            columns: ['conta_custodia_id']
            isOneToOne: false
            referencedRelation: 'ti_conta_custodia'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_transacoes_tipo_transacao_id_fkey'
            columns: ['tipo_transacao_id']
            isOneToOne: false
            referencedRelation: 'ti_tipo_transacoes'
            referencedColumns: ['id']
          }
        ]
      }
      ti_user_integrations: {
        Row: {
          created_at: string | null
          integration_name: string
          is_active: boolean | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          integration_name: string
          is_active?: boolean | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          integration_name?: string
          is_active?: boolean | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'fk_ti_user_integrations_global'
            columns: ['integration_name']
            isOneToOne: false
            referencedRelation: 'ti_global_integration_data'
            referencedColumns: ['integration_name']
          }
        ]
      }
      ti_watchlists: {
        Row: {
          id: number
          created_at: string | null
          user_id: string
          nome: string
        }
        Insert: {
          id?: number
          created_at?: string | null
          user_id: string
          nome: string
        }
        Update: {
          id?: number
          created_at?: string | null
          user_id?: string
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: 'ti_watchlists_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['id']
          }
        ]
      }
      ti_watchlist_items: {
        Row: {
          id: number
          created_at: string | null
          watchlist_id: number
          ativo_id: number
        }
        Insert: {
          id?: number
          created_at?: string | null
          watchlist_id: number
          ativo_id: number
        }
        Update: {
          id?: number
          created_at?: string | null
          watchlist_id?: number
          ativo_id?: number
        }
        Relationships: [
          {
            foreignKeyName: 'ti_watchlist_items_ativo_id_fkey'
            columns: ['ativo_id']
            isOneToOne: false
            referencedRelation: 'ti_ativos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_watchlist_items_watchlist_id_fkey'
            columns: ['watchlist_id']
            isOneToOne: false
            referencedRelation: 'ti_watchlists'
            referencedColumns: ['id']
          }
        ]
      }
    }
    Views: {
      v_ti_ativos_mercado: {
        Row: {
          id: number | null
          imagem_ativo: string | null
          codigo_negociacao: string | null
          nome_completo: string | null
          tipo_tipologia: string | null
          cotacao: number | null
          variacao: number | null
          numero_negocios: number | null
          quantidade: number | null
          montante: number | null
        }
        Insert: {
          id?: number | null
          imagem_ativo?: string | null
          codigo_negociacao?: string | null
          nome_completo?: string | null
          tipo_tipologia?: string | null
          cotacao?: number | null
          variacao?: number | null
          numero_negocios?: number | null
          quantidade?: number | null
          montante?: number | null
        }
        Update: {
          id?: number | null
          imagem_ativo?: string | null
          codigo_negociacao?: string | null
          nome_completo?: string | null
          tipo_tipologia?: string | null
          cotacao?: number | null
          variacao?: number | null
          numero_negocios?: number | null
          quantidade?: number | null
          montante?: number | null
        }
        Relationships: []
      }
      v_ti_ativos_resumo: {
        Row: {
          ativo_id: number | null
          codigo_negociacao: string | null
          codigo_negociacao_norm: string | null
          data_emissao: string | null
          data_maturidade: string | null
          imagem_ativo: string | null
          isin: string | null
          maturidade_em_anos: number | null
          moeda_codigo: string | null
          moeda_id: number | null
          moeda_nome: string | null
          nome_ativo: string | null
          nome_ativo_norm: string | null
          periodicidade_cupao: string | null
          taxa_cupao: number | null
          tipo_ativo: string | null
          valor_nominal: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'ti_ativos_moeda_fkey'
            columns: ['moeda_id']
            isOneToOne: false
            referencedRelation: 'ti_moedas'
            referencedColumns: ['id']
          }
        ]
      }
      v_ti_transacoes_detalhe: {
        Row: {
          ativo_id: number | null
          cliente_id: number | null
          cliente_nome: string | null
          codigo_negociacao: string | null
          comissao_bodiva: number | null
          comissao_cevama: number | null
          comissao_correctora: number | null
          conta_custodia: string | null
          conta_custodia_id: number | null
          correctora: string | null
          data_emissao: string | null
          data_liquidacao: string | null
          data_maturidade: string | null
          descricao_tipologia_ativo: string | null
          iac: number | null
          isin: string | null
          iva: number | null
          juros_corridos_brutos: number | null
          juros_corridos_liquidos: number | null
          maturidade_anos: number | null
          mercado: Database['public']['Enums']['ti_mercado'] | null
          moeda_codigo: string | null
          moeda_id: number | null
          moeda_nome: string | null
          nome_ativo: string | null
          periodicidade_cupao: string | null
          preco: number | null
          quantidade: number | null
          sector: string | null
          taxa_cupao: number | null
          tipo_ativo: string | null
          tipo_transacao: string | null
          tipo_transacao_id: number | null
          total_movimentar: number | null
          transacao_id: number | null
          valor_nominal: number | null
          preco_medio: number | null
          custo_compra: number | null
          margem_venda: number | null
          lucros_realizados: number | null
          preco_medio_dirty: number | null
          custo_compra_dirty: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'ti_ativos_moeda_fkey'
            columns: ['moeda_id']
            isOneToOne: false
            referencedRelation: 'ti_moedas'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ti_transacoes_conta_custodia_id_fkey'
            columns: ['conta_custodia_id']
            isOneToOne: false
            referencedRelation: 'ti_conta_custodia'
            referencedColumns: ['id']
          }
        ]
      }
      v_livro_ordens_calculado: {
        Row: {
          id: number | null
          ativo_id: number | null
          isin: string | null
          ranking: number | null
          data_oferta: string | null
          ultima_cotacao: number | null
          vnua_dividendos: number | null
          qtd_compra: number | null
          preco_compra: number | null
          yield_compra: number | null
          qtd_venda: number | null
          preco_venda: number | null
          yield_venda: number | null
          data_atualizacao: string | null
          codigo_negociacao: string | null
          dias_corridos: number | null
          juros_corridos: number | null
          dirty_price_compra: number | null
          dirty_price_venda: number | null
          data_ultimo_cupao: string | null
          data_proximo_cupao: string | null
        }
        Insert: {
          id?: number | null
          ativo_id?: number | null
          isin?: string | null
          ranking?: number | null
          data_oferta?: string | null
          ultima_cotacao?: number | null
          vnua_dividendos?: number | null
          qtd_compra?: number | null
          preco_compra?: number | null
          yield_compra?: number | null
          qtd_venda?: number | null
          preco_venda?: number | null
          yield_venda?: number | null
          data_atualizacao?: string | null
          codigo_negociacao?: string | null
          dias_corridos?: number | null
          juros_corridos?: number | null
          dirty_price_compra?: number | null
          dirty_price_venda?: number | null
          data_ultimo_cupao?: string | null
          data_proximo_cupao?: string | null
        }
        Update: {
          id?: number | null
          ativo_id?: number | null
          isin?: string | null
          ranking?: number | null
          data_oferta?: string | null
          ultima_cotacao?: number | null
          vnua_dividendos?: number | null
          qtd_compra?: number | null
          preco_compra?: number | null
          yield_compra?: number | null
          qtd_venda?: number | null
          preco_venda?: number | null
          yield_venda?: number | null
          data_atualizacao?: string | null
          codigo_negociacao?: string | null
          dias_corridos?: number | null
          juros_corridos?: number | null
          dirty_price_compra?: number | null
          dirty_price_venda?: number | null
          data_ultimo_cupao?: string | null
          data_proximo_cupao?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      adicionar_cambio: {
        Args: { p_codigo: string, p_data: string, p_taxa: number }
        Returns: undefined
      }
      fn_get_watchlist_completa: {
        Args: { p_watchlist_id: number }
        Returns: {
          ativo_id: number
          codigo_negociacao: string
          imagem_ativo: string | null
          nome_completo: string | null
          tipo_tipologia: string | null
          cotacao: number
          variacao: number
          numero_negocios_dia: number
          montante_dia: number
          preco_compra: number | null
          qtd_melhor_compra: number
          preco_venda: number | null
          qtd_melhor_venda: number
          yield_compra: number | null
          yield_venda: number | null
          dirty_price_compra: number | null
          dirty_price_venda: number | null
          juros_corridos: number | null
          dias_corridos: number | null
          data_proximo_cupao: string | null
          data_maturidade: string | null
          volume_3m: number
          volume_6m: number
          volume_1y: number
          negocios_3m: number
          negocios_6m: number
          negocios_1y: number
        }[]
      }
      fn_get_historico_negociacoes: {
        Args: { p_start_date: string, p_end_date: string }
        Returns: {
          id: number
          imagem_ativo: string | null
          codigo_negociacao: string
          nome_completo: string | null
          tipo_tipologia: string | null
          cotacao_final: string
          cotacao_inicial: string
          variacao_periodo: number
          total_negocios: number
          total_quantidade: string
          total_montante: string
        }[]
      }
      fn_get_taxa_iac: {
        Args: {
          p_data_evento: string
          p_data_emissao: string | null
          p_data_maturidade: string | null
        }
        Returns: number
      }
      f_buscar_ativos: {
        Args: { p_query: string }
        Returns: {
          ativo_id: number | null
          codigo_negociacao: string | null
          codigo_negociacao_norm: string | null
          data_emissao: string | null
          data_maturidade: string | null
          imagem_ativo: string | null
          isin: string | null
          maturidade_em_anos: number | null
          moeda_codigo: string | null
          moeda_id: number | null
          moeda_nome: string | null
          nome_ativo: string | null
          nome_ativo_norm: string | null
          periodicidade_cupao: string | null
          taxa_cupao: number | null
          tipo_ativo: string | null
          valor_nominal: number | null
        }[]
        SetofOptions: {
          from: '*'
          to: 'v_ti_ativos_resumo'
          isOneToOne: false
          isSetofReturn: true
        }
      }
      f_calcular_comissao: {
        Args: {
          p_data_cambio: string
          p_max_aoa: number
          p_min_aoa: number
          p_moeda_id: number
          p_taxa: number
          p_valor_base: number
        }
        Returns: number
      }
      f_carteira_posicao_historica: {
        Args: { p_data: string }
        Returns: {
          ativo_id: number
          bodiva_base: number
          bodiva_max: number
          bodiva_min: number
          cevama_base: number
          cevama_max: number
          cevama_min: number
          conta_custodia_id: number
          correctora_base: number
          correctora_max: number
          correctora_min: number
          cotacao_dia_anterior: number
          data_calculo: string
          data_proximo_cupao: string
          data_ultimo_cupao: string
          dias_corridos: number
          iac: number
          juros_corridos_brutos: number
          juros_corridos_liquidos: number
          mais_menos_valias: number
          preco_medio: number
          quantidade: number
          ultima_cotacao: number
          valor_investido: number
          variacao_cotacao: number
          variacao_cotacao_pct: number
          variacao_vm: number
          vm_atual: number
          vm_dia_anterior: number
          preco_medio_dirty: number
          valor_investido_dirty: number
        }[]
      }
      f_carteira_posicao_historica_v2: {
        Args: { p_data: string }
        Returns: {
          ativo_id: number
          bodiva_base: number
          bodiva_max: number
          bodiva_min: number
          cevama_base: number
          cevama_max: number
          cevama_min: number
          conta_custodia_id: number
          correctora_base: number
          correctora_max: number
          correctora_min: number
          cotacao_dia_anterior: number
          data_calculo: string
          data_proximo_cupao: string
          data_ultimo_cupao: string
          dias_corridos: number
          iac: number
          juros_corridos_brutos: number
          juros_corridos_liquidos: number
          mais_menos_valias: number
          preco_medio: number
          quantidade: number
          ultima_cotacao: number
          valor_investido: number
          variacao_cotacao: number
          variacao_cotacao_pct: number
          variacao_vm: number
          vm_atual: number
          vm_dia_anterior: number
          juros_recebidos: number
          dividendos_recebidos: number
        }[]
      }
      f_carteira_saldos: {
        Args: never
        Returns: {
          out_ativo_id: number
          out_conta_custodia_id: number
          out_data_calculo: string
          out_data_proximo_cupao: string
          out_data_ultimo_cupao: string
          out_dias_corridos: number
          out_iac: number
          out_iac_seg: number
          out_juros_corridos_brutos: number
          out_juros_corridos_brutos_seg: number
          out_juros_corridos_liquidos: number
          out_juros_corridos_liquidos_seg: number
          out_preco_medio: number
          out_quantidade: number
          out_valor_investido: number
          out_preco_medio_dirty: number
          out_valor_investido_dirty: number
        }[]
      }
      f_carteira_saldos_mercado: {
        Args: never
        Returns: {
          ativo_id: number
          bodiva_base: number
          bodiva_max: number
          bodiva_min: number
          cevama_base: number
          cevama_max: number
          cevama_min: number
          conta_custodia_id: number
          correctora_base: number
          correctora_max: number
          correctora_min: number
          cotacao_dia_anterior: number
          data_calculo: string
          data_proximo_cupao: string
          data_ultimo_cupao: string
          dias_corridos: number
          juros_corridos_brutos: number
          juros_corridos_brutos_seg: number
          juros_corridos_liquidos: number
          juros_corridos_liquidos_seg: number
          mais_menos_valias: number
          preco_medio: number
          quantidade: number
          ultima_cotacao: number
          valor_investido: number
          variacao_cotacao: number
          variacao_cotacao_pct: number
          variacao_vm: number
          vm_atual: number
          vm_dia_anterior: number
          preco_medio_dirty: number
          valor_investido_dirty: number
        }[]
      }
      f_carteira_saldos_mercado_v2: {
        Args: never
        Returns: {
          out_conta_custodia_id: number
          out_ativo_id: number
          out_quantidade: number
          out_preco_medio: number
          out_valor_investido: number
          out_data_ultimo_cupao: string
          out_data_proximo_cupao: string
          out_dias_corridos: number
          out_juros_corridos_brutos: number
          out_juros_corridos_brutos_seg: number
          out_juros_corridos_liquidos: number
          juros_recebidos: number
          dividendos_recebidos: number
          ultima_cotacao: number
          cotacao_dia_anterior: number
          variacao_cotacao: number
          variacao_cotacao_pct: number
          vm_dia_anterior: number
          vm_atual: number
          variacao_vm: number
          mais_menos_valias: number
          correctora_base: number
          correctora_min: number
          correctora_max: number
          cevama_base: number
          cevama_min: number
          cevama_max: number
          bodiva_base: number
          bodiva_min: number
          bodiva_max: number
          out_data_calculo: string
        }[]
      }
      f_conceder_acesso_conta: {
        Args: {
          p_conta_custodia_id: number
          p_tipo_acesso?: Database['public']['Enums']['ti_tipo_acesso_conta']
          p_user_id: string
        }
        Returns: Json
      }
      f_recalcular_pm_historico_ativo: {
        Args: { p_ativo_id: number, p_conta_id: number }
        Returns: undefined
      }
      f_criar_conta_custodia: {
        Args: {
          p_cliente_id: number
          p_conta: string
          p_correctora_id: number
          p_descricao: string
          p_user_id: string
        }
        Returns: Json
      }
      f_deletar_posicao_financeira: {
        Args: { p_id: number }
        Returns: {
          msg: string
          success: boolean
        }[]
      }
      f_editar_posicao_financeira: {
        Args: {
          p_classe: string
          p_cliente_id: number
          p_descricao: string
          p_id: number
          p_user_id: string
          p_valor: number
        }
        Returns: {
          msg: string
          success: boolean
        }[]
      }
      f_inserir_posicao_financeira: {
        Args: {
          p_classe: string
          p_cliente_id: number
          p_descricao: string
          p_user_id: string
          p_valor: number
        }
        Returns: {
          msg: string
          success: boolean
        }[]
      }
      f_user_e_gestor: { Args: never, Returns: boolean }
      fn_atualizar_historico_cupoes: {
        Args: { p_conta_custodia_id?: number, p_data_fim?: string }
        Returns: {
          contas_processadas: number
          cupoes_snapshots_criados: number
          data_inicio_usada: string
          transacoes_cupoes_inseridas: number
        }[]
      }
      fn_backfill_cupoes_posicoes: {
        Args: { p_conta_custodia_id?: number, p_data_fim?: string }
        Returns: {
          contas_processadas: number
          cupoes_encontrados: number
          cupoes_processados: number
          data_inicio_usada: string
          snapshots_inseridos: number
        }[]
      }
      fn_calcular_datas_cupao: {
        Args: {
          p_data_teorica: string
          p_mercado?: Database['public']['Enums']['ti_mercado']
        }
        Returns: {
          data_pagamento: string
          data_record: string
        }[]
      }
      fn_congelar_posicoes_para_cupao: {
        Args: { p_calendario_cupoes_id: number }
        Returns: number
      }
      fn_gerar_calendario_cupoes_ativo: {
        Args: {
          p_ativo_id: number
          p_mercado?: Database['public']['Enums']['ti_mercado']
        }
        Returns: number
      }
      fn_gerar_transacoes_cupoes_historicos: {
        Args: {
          p_conta_custodia_id?: number
          p_data_fim?: string
          p_data_inicio?: string
        }
        Returns: {
          contas_processadas: number
          cupoes_processados: number
          data_inicio_usada: string
          transacoes_inseridas: number
        }[]
      }
      fn_is_dia_util: {
        Args: {
          p_data: string
          p_mercado?: Database['public']['Enums']['ti_mercado']
        }
        Returns: boolean
      }
      fn_job_diario_cupoes: {
        Args: { p_data?: string }
        Returns: {
          cambios_preenchidos: number
          cupoes_processados: number
          data_referencia: string
          snapshots_inseridos: number
          transacoes_criadas: number
        }[]
      }
      fn_meses_cupao: { Args: { periodicidade: string }, Returns: number }
      fn_normalizar_taxa_percentual: {
        Args: { p_taxa: number }
        Returns: number
      }
      fn_preencher_cambio_cupoes_ate: {
        Args: { p_data?: string }
        Returns: number
      }
      fn_preencher_cambio_cupoes_do_dia: {
        Args: { p_data?: string }
        Returns: number
      }
      fn_processar_cupoes_do_dia: {
        Args: { p_data?: string }
        Returns: {
          cupoes_encontrados: number
          cupoes_processados: number
          data_referencia: string
          snapshots_inseridos: number
        }[]
      }
      fn_processar_dividendos: {
        Args: { p_conta_custodia_id?: number, p_data_fim?: string }
        Returns: {
          contas_processadas: number
          dividendos_processados: number
          transacoes_criadas: number
        }[]
      }
      fn_proximo_cupao: {
        Args: { emissao: string, maturidade: string, periodicidade: string }
        Returns: string
      }
      fn_proximo_cupao_as_of: {
        Args: {
          emissao: string
          maturidade: string
          p_data: string
          periodicidade: string
        }
        Returns: string
      }
      fn_proximo_dia_util: {
        Args: {
          p_data: string
          p_mercado?: Database['public']['Enums']['ti_mercado']
        }
        Returns: string
      }
      fn_registar_cupoes_do_dia: {
        Args: { p_data?: string }
        Returns: {
          data_referencia: string
          transacoes_criadas: number
        }[]
      }
      fn_ultimo_cupao: {
        Args: { emissao: string, maturidade: string, periodicidade: string }
        Returns: string
      }
      fn_ultimo_cupao_as_of: {
        Args: {
          emissao: string
          maturidade: string
          p_data: string
          periodicidade: string
        }
        Returns: string
      }
      fn_upsert_ativo_bodiva_n8n: {
        Args: { payload: Json }
        Returns: undefined
      }
      ingest_daily_market_data: {
        Args: { p_market_data: Json }
        Returns: undefined
      }
    }
    Enums: {
      ti_mercado: 'primário' | 'secundário'
      ti_papel_enum: 'admin' | 'gestor' | 'investidor'
      ti_tipo_acesso_conta: 'proprietario' | 'gestor' | 'leitura' | 'edicao'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
  | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
  | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
      & DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    & DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
      ? R
      : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables']
    & DefaultSchema['Views'])
    ? (DefaultSchema['Tables']
      & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
        ? R
        : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
  | keyof DefaultSchema['Tables']
  | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
    Insert: infer I
  }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
  | keyof DefaultSchema['Tables']
  | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
    Update: infer U
  }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
  | keyof DefaultSchema['Enums']
  | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
  | keyof DefaultSchema['CompositeTypes']
  | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      ti_mercado: ['primário', 'secundário'],
      ti_papel_enum: ['admin', 'gestor', 'investidor'],
      ti_tipo_acesso_conta: ['proprietario', 'gestor', 'leitura', 'edicao']
    }
  }
} as const
