interface ExportOptions {
  filename?: string
  sheetName?: string
}

export const useExportToExcel = () => {
  /**
   * Exporta dados para arquivo Excel
   * @param data - Array de objetos com os dados a exportar
   * @param columns - Definições das colunas (do TanStack Table)
   * @param visibleColumnIds - IDs das colunas que devem ser exportadas
   * @param options - Opções adicionais
   */
  const exportToExcel = async <T = Record<string, unknown>>(
    data: T[],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    columns: any[],
    visibleColumnIds: string[],
    options: ExportOptions = {}
  ) => {
    // Verificações de segurança
    if (!data || data.length === 0) {
      console.warn('Nenhum dado para exportar')
      return
    }

    if (!columns || columns.length === 0) {
      console.error('Colunas não definidas para exportação')
      return
    }

    if (!visibleColumnIds || visibleColumnIds.length === 0) {
      console.warn('Nenhuma coluna visível definida, usando todas as colunas')
      visibleColumnIds = columns.map(col => 'accessorKey' in col ? col.accessorKey : col.id).filter(Boolean)
    }

    // Importação dinâmica para evitar erros de SSR com a lib xlsx
    const XLSX = await import('xlsx')

    // Gerar nome do arquivo com timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
    const filename = options.filename || `export_${timestamp}.xlsx`
    const sheetName = options.sheetName || 'Dados'

    // Filtrar apenas colunas visíveis (excluir 'actions')
    const exportColumns = columns.filter((col) => {
      const colId = 'accessorKey' in col ? col.accessorKey : col.id
      return colId && colId !== 'actions' && visibleColumnIds.includes(colId as string)
    })

    // Extrair headers
    const headers = exportColumns.map((col) => {
      if ('header' in col) {
        return col.header as string
      }
      return 'accessorKey' in col ? col.accessorKey as string : col.id as string
    })

    // Extrair dados
    const rows = data.map((item) => {
      return exportColumns.map((col) => {
        const colId = 'accessorKey' in col ? col.accessorKey : col.id

        if (!colId) return ''

        const value = item[colId as keyof T]

        // Se a coluna tem um cell renderer customizado, tentar extrair o valor formatado
        // Para simplificar, vamos usar o valor bruto e aplicar formatação básica
        if (value === null || value === undefined) return '—'

        // Conversão de tipos para formato apropriado
        if (typeof value === 'number') {
          return value
        }

        if (typeof value === 'boolean') {
          return value ? 'Sim' : 'Não'
        }

        // Datas em formato ISO -> converter para DD/MM/YYYY
        if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
          try {
            const date = new Date(value)
            return date.toLocaleDateString('pt-PT')
          } catch {
            return value
          }
        }

        return String(value)
      })
    })

    // Criar worksheet
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows])

    // Ajustar largura das colunas automaticamente
    const columnWidths = headers.map((_, i) => {
      const maxLength = Math.max(
        headers[i]?.length || 0,
        ...rows.map(row => String(row[i] || '').length)
      )
      return { wch: Math.min(maxLength + 2, 50) } // Máximo de 50 caracteres
    })
    worksheet['!cols'] = columnWidths

    // Criar workbook e adicionar worksheet
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName)

    // Gerar arquivo e fazer download
    XLSX.writeFile(workbook, filename)
  }

  return {
    exportToExcel
  }
}
