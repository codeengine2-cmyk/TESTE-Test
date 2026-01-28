# Regras de Idioma

## Comunicação com o Utilizador

O agente deve **sempre comunicar em português** com o utilizador, incluindo:
- Respostas a perguntas
- Explicações de código
- Descrições de alterações realizadas
- Mensagens durante execução de tarefas de specs
- Resumos de trabalho concluído

## Comentários no Código

Todos os comentários no código devem ser escritos em **português de Portugal**, incluindo:
- Comentários de linha (`//`)
- Comentários de bloco (`/* */`)
- Documentação de funções e tipos (JSDoc/TSDoc)
- TODOs e FIXMEs
- Comentários explicativos de lógica

### Exemplos

```typescript
// Calcula o juro acumulado até à data de liquidação
function calcularJuroAcumulado(dataLiquidacao: Date): number {
  /* 
   * Fórmula: (taxa cupão / frequência) * (dias decorridos / dias do período)
   * Nota: Considera convenção de contagem de dias ACT/360
   */
  return resultado
}

/**
 * Obtém a lista de transações do cliente
 * @param clienteId - Identificador único do cliente
 * @returns Lista de transações ordenadas por data
 */
async function obterTransacoes(clienteId: string): Promise<Transaction[]> {
  // TODO: Implementar paginação para grandes volumes de dados
  return []
}
```

## Nomenclatura de Código

A nomenclatura de variáveis, funções, tipos e ficheiros deve seguir as convenções técnicas em inglês (padrão da indústria), mas os comentários explicativos devem ser em português.

```typescript
// Correcto: nome técnico em inglês, comentário em português
const accruedInterest = calculateAccruedInterest() // Juro acumulado calculado

// Evitar: misturar idiomas na nomenclatura
const juroAcumulado = calcularJuroAcumulado() // Não recomendado
```

## Mensagens de Commit e Documentação

- Mensagens de commit podem ser em inglês (convenção Git)
- Documentação técnica (README, SETUP) pode ser em inglês ou português conforme o contexto
- Steering files e specs devem ser em português
