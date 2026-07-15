// Screen and print rules now live together in
// `enrollment-documentation-card-print-styles.ts` (typography/table rules are
// unscoped so the on-screen preview matches the printed page; only chrome
// hiding and page-break control are scoped to `@media print`). This module
// keeps the previous route-level export name so `page.tsx` does not need to
// change its import.
export { ENROLLMENT_DOCUMENTATION_CARD_PRINT_STYLES as ENROLLMENT_DOCUMENTATION_CARD_PRINT_ROUTE_STYLES } from './enrollment-documentation-card-print-styles';
