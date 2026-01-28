# Implementation Plan - Fix Table Pagination

- [x] 1. Fix UTable pagination configuration in RealTimePortfolioTable.vue
  - Add proper import for `getPaginationRowModel` from `@tanstack/vue-table`
  - Update `pagination-options` prop to include `getPaginationRowModel()`
  - Verify `autoResetPageIndex: false` is correctly set
  - _Requirements: 1.1, 1.2, 1.3, 3.1_

- [ ]* 1.1 Write property test for page size limiting visible rows
  - **Property 1: Page size limits visible rows**
  - **Validates: Requirements 1.1**

- [ ]* 1.2 Write property test for page size change updates
  - **Property 2: Page size change updates display**
  - **Validates: Requirements 1.2**

- [ ]* 1.3 Write property test for page navigation
  - **Property 3: Page navigation shows correct rows**
  - **Validates: Requirements 1.3**

- [x] 2. Update useTablePagination composable for correct total items calculation
  - Fix `totalItems` calculation to use `getExpandedRowModel()` correctly
  - Ensure `watchEffect` dependencies are properly tracked
  - Remove any direct DOM manipulation
  - Update `setPageSize` to use TanStack Table API correctly
  - Update `goToPage` to use TanStack Table API correctly
  - _Requirements: 2.1, 2.2, 2.5, 3.2, 3.3, 3.4_

- [ ]* 2.1 Write property test for grouping state persistence
  - **Property 4: Grouping state persists across pagination**
  - **Validates: Requirements 1.4**

- [ ]* 2.2 Write property test for total items calculation
  - **Property 6: Total items calculation is accurate**
  - **Validates: Requirements 2.1**

- [ ]* 2.3 Write property test for item range display
  - **Property 7: Item range display is correct**
  - **Validates: Requirements 2.2**

- [ ]* 2.4 Write property test for pagination recalculation
  - **Property 8: Pagination recalculates on data changes**
  - **Validates: Requirements 2.5**

- [ ]* 2.5 Write property test for expanded row model calculation
  - **Property 9: Expanded row model calculates visible rows correctly**
  - **Validates: Requirements 3.3**

- [ ] 3. Add view mode change handler to reset pagination
  - Add watcher for `viewMode` changes
  - Reset `pageIndex` to 0 when view mode changes
  - Ensure this works with all three view modes (aggregated, client_account, account)
  - _Requirements: 1.5_

- [ ]* 3.1 Write property test for view mode reset
  - **Property 5: View mode change resets to first page**
  - **Validates: Requirements 1.5**

- [ ] 4. Add error handling for edge cases
  - Add validation for page index bounds
  - Add validation for page size options
  - Add handling for empty data state
  - Add handling for rapid state changes
  - Add handling for grouping changes during pagination
  - _Requirements: 2.3, 2.4_

- [ ]* 4.1 Write unit tests for error handling
  - Test invalid page index clamping
  - Test invalid page size fallback
  - Test empty data handling
  - Test rapid state changes
  - Test grouping changes during pagination
  - _Requirements: 2.3, 2.4_

- [ ] 5. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. Verify pagination works with all view modes
  - Test pagination with aggregated view
  - Test pagination with client_account view (4 levels of grouping)
  - Test pagination with account view (3 levels of grouping)
  - Verify expand/collapse works correctly with pagination
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [ ]* 6.1 Write integration tests for pagination with grouping
  - Test full pagination flow with grouped data
  - Test expand/collapse with pagination
  - Test view mode switches with pagination
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [ ] 7. Final Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.
