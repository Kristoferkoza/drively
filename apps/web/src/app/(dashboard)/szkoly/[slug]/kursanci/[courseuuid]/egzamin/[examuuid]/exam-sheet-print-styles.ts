import { buildPrintIsolation } from '@/lib/print/isolation';

// Typography applies on screen and in print so the preview matches the page;
// only chrome hiding is scoped to `@media print`, as the other print sheets do.
export const EXAM_SHEET_PRINT_STYLES = `
[data-exam-sheet-root] {
  color: #111;
  background: #ffffff;
  font-family: Arial, sans-serif;
  font-size: 11pt;
  line-height: 1.5;
}

/* The paper declares its own ink above, but a utility class beats an element
   rule, so the theme's muted grey painted itself onto white paper: a shade
   picked to sit on a dark page reads at 3.6:1 here. Secondary ink on paper is
   a lighter black, not a theme colour. */
[data-exam-sheet-root] .text-muted-foreground {
  color: #555;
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
