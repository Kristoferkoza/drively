import { buildPrintIsolation } from '@/lib/print/isolation';

// Typography applies on screen and in print so the preview matches the page;
// only chrome hiding is scoped to `@media print` (mirrors L26-DOC-03).
export const EXAM_SHEET_PRINT_STYLES = `
[data-exam-sheet-root] {
  color: #111;
  background: #ffffff;
  font-family: Arial, sans-serif;
  font-size: 11pt;
  line-height: 1.5;
}

@media print {
  ${buildPrintIsolation('data-exam-sheet-root')}

  [data-exam-sheet-print-chrome] {
    display: none !important;
  }

  [data-exam-sheet-root] section {
    break-inside: avoid;
  }

  @page {
    margin: 14mm;
  }
}
`;
