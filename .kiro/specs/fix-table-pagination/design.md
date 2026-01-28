# Design Document - Fix Table Pagination

## Overview

Este documento descreve o design da solução para corrigir a funcionalidade de paginação no componente `RealTimePortfolioTable.vue`. O problema principal é que a paginação não está sendo aplicada aos dados, resultando em todas as linhas sendo exibidas simultaneamente.

A solução envolve:
1. Corrigir a configuração do `UTable` para usar corretamente o `getPaginationRowModel()` do TanStack Table
2. Ajustar o composable `useTablePagination` para sincronizar corretamente com a API do TanStack Table
3. Garantir que o cálculo do total de itens considere corretamente o agrupamento e expansão de linhas

## Architecture

### Componentes Envolvidos

```
RealTimePortfolioTable.vue
├── UTable (Nuxt UI)
│   └── TanStack Table API
├── useTablePagination (composable)
│   ├── Estado de paginação
│   ├── Cálculos de range
│   └── Funções de controle
└── TablePaginationControls.vue
    ├── USelectMenu (page size)
    └── UPagination (navegação)
```

### Fluxo de Dados

```
1. Dados → UTable → TanStack Table API
2. TanStack Table API → getPaginationRowModel() → Dados Paginados
3. Estado de Paginação ↔ v-model:pagination ↔ UTable
4. Composable → Cálculos → TablePaginationControls
5. User Interaction → TablePaginationControls → Composable → TanStack Table API
```

## Components and Interfaces

### 1. UTable Configuration

O `UTable` precisa ser configurado com:

```typescript
interface TablePaginationConfig {
  // v-model para sincronização bidirecional
  'v-model:pagination': {
    pageIndex: number  // 0-based
    pageSize: number
  }
  
  // Opções de paginação (OBRIGATÓRIO para paginação client-side)
  'pagination-options': {
    getPaginationRowModel: () => RowModel<T>
    autoResetPageIndex: boolean
  }
  
  // Estado de expansão (para cálculo correto do total)
  'v-model:expanded': Record<string, boolean>
}
```

### 2. useTablePagination Composable

```typescript
interface UseTablePaginationParams {
  tableRef: Ref<any>           // Referência ao componente UTable
  data: Ref<any[]>             // Dados da tabela
  grouping?: Ref<string[]>     // Colunas de agrupamento
  defaultPageSize: number      // Tamanho padrão da página
  pageSizeOptions: number[]    // Opções disponíveis
}

interface UseTablePaginationReturn {
  // Estado (v-model)
  pagination: Ref<PaginationState>
  expanded: Ref<ExpandedState>
  
  // Valores computados
  totalItems: Ref<number>
  currentPage: ComputedRef<number>  // 1-based para UI
  startItem: ComputedRef<number>
  endItem: ComputedRef<number>
  pageSizeSelectOptions: ComputedRef<SelectOption[]>
  
  // Ações
  setPageSize: (size: number) => void
  goToPage: (page: number) => void  // 1-based
}
```

### 3. TablePaginationControls

```typescript
interface TablePaginationControlsProps {
  currentPage: number          // 1-based
  pageSize: number
  totalItems: number
  selectOptions: SelectOption[]
  startItem: number
  endItem: number
}

interface TablePaginationControlsEmits {
  'update:page': (page: number) => void      // 1-based
  'update:pageSize': (size: number) => void
}
```

## Data Models

### PaginationState

```typescript
interface PaginationState {
  pageIndex: number  // 0-based (TanStack Table convention)
  pageSize: number
}
```

### ExpandedState

```typescript
type ExpandedState = Record<string, boolean>
// Exemplo: { '0': true, '1': false, '2': true }
```

### SelectOption

```typescript
interface SelectOption {
  label: string
  value: number
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Page size limits visible rows

*For any* table with data and a configured page size, the number of visible rows in the DOM should equal the page size (or less if on the last page with fewer remaining items)

**Validates: Requirements 1.1**

### Property 2: Page size change updates display

*For any* valid page size value from the available options, changing the page size should result in the table displaying exactly that number of rows (or fewer on the last page)

**Validates: Requirements 1.2**

### Property 3: Page navigation shows correct rows

*For any* valid page index, navigating to that page should display only the rows corresponding to that page's range (pageIndex * pageSize to (pageIndex + 1) * pageSize)

**Validates: Requirements 1.3**

### Property 4: Grouping state persists across pagination

*For any* table with grouped data and expanded groups, changing pages should preserve which groups are expanded/collapsed

**Validates: Requirements 1.4**

### Property 5: View mode change resets to first page

*For any* view mode change, the page index should be reset to 0 (first page)

**Validates: Requirements 1.5**

### Property 6: Total items calculation is accurate

*For any* combination of data, grouping, and filters, the calculated total items should equal the number of rows in the expanded row model

**Validates: Requirements 2.1**

### Property 7: Item range display is correct

*For any* page index and page size, the displayed range (startItem-endItem) should correctly represent the 1-based indices of visible items

**Validates: Requirements 2.2**

### Property 8: Pagination recalculates on data changes

*For any* change in filters or grouping that affects the total number of visible rows, the pagination should automatically recalculate and adjust the current page if necessary

**Validates: Requirements 2.5**

### Property 9: Expanded row model calculates visible rows correctly

*For any* grouped table configuration, using `getExpandedRowModel()` should return the correct count of visible rows considering which groups are expanded or collapsed

**Validates: Requirements 3.3**

## Error Handling

### 1. Invalid Page Index

**Scenario**: User tries to navigate to a page that doesn't exist

**Handling**:
- Clamp page index to valid range [0, maxPageIndex]
- maxPageIndex = Math.max(0, Math.ceil(totalItems / pageSize) - 1)

### 2. Invalid Page Size

**Scenario**: Page size value is not in the allowed options

**Handling**:
- Validate against `pageSizeOptions` array
- Fall back to `defaultPageSize` if invalid
- Log warning in development mode

### 3. Empty Data

**Scenario**: Table has no data

**Handling**:
- Set totalItems to 0
- Display empty state
- Disable pagination controls

### 4. Rapid State Changes

**Scenario**: User rapidly changes page size or navigates pages

**Handling**:
- Use TanStack Table's built-in state management (no debouncing needed)
- Ensure `autoResetPageIndex: false` to prevent unwanted resets

### 5. Grouping Changes During Pagination

**Scenario**: User changes grouping while on a page other than the first

**Handling**:
- Reset to first page (pageIndex = 0)
- Recalculate totalItems based on new grouping
- Preserve expanded state structure if possible

## Testing Strategy

### Unit Tests

1. **Composable Tests** (`useTablePagination.test.ts`)
   - Test pagination state initialization
   - Test setPageSize function
   - Test goToPage function
   - Test computed values (currentPage, startItem, endItem)
   - Test pageSizeSelectOptions transformation

2. **Component Tests** (`TablePaginationControls.test.ts`)
   - Test rendering with different prop values
   - Test emit events on user interaction
   - Test disabled states for navigation buttons

### Property-Based Tests

Property-based tests will be implemented using `@fast-check/vitest` to verify the correctness properties defined above.

1. **Property 1-3**: Generate random data sets, page sizes, and page indices to verify pagination behavior
2. **Property 4**: Generate random grouping configurations and verify state persistence
3. **Property 5**: Test all view mode transitions
4. **Property 6-7**: Generate random data and verify calculations
5. **Property 8-9**: Generate random grouping and filter scenarios

### Integration Tests

1. **Full Pagination Flow**
   - Load table with data
   - Change page size
   - Navigate through pages
   - Verify correct rows are displayed at each step

2. **Pagination with Grouping**
   - Load grouped data
   - Expand/collapse groups
   - Navigate pages
   - Verify correct behavior

3. **Pagination with View Mode Changes**
   - Switch between view modes
   - Verify pagination resets
   - Verify data updates correctly

## Implementation Notes

### Key Changes Required

1. **RealTimePortfolioTable.vue**
   - Add `getPaginationRowModel` import from `@tanstack/vue-table`
   - Pass `getPaginationRowModel()` in `pagination-options`
   - Ensure `autoResetPageIndex: false` is set

2. **useTablePagination.ts**
   - Remove direct DOM manipulation or calculations that bypass TanStack Table
   - Use `tableApi.getRowModel().rows.length` for paginated row count
   - Use `tableApi.getExpandedRowModel().rows.length` for total items with grouping
   - Ensure `watchEffect` properly tracks dependencies

3. **TablePaginationControls.vue**
   - No changes required (already correctly implemented)

### Performance Considerations

- `getPaginationRowModel()` is memoized by TanStack Table
- `watchEffect` will only re-run when dependencies change
- Grouping calculations are optimized by TanStack Table's internal caching

### Compatibility

- Nuxt UI 4.1+
- TanStack Table v8+
- Vue 3 Composition API
- TypeScript 5.9+
