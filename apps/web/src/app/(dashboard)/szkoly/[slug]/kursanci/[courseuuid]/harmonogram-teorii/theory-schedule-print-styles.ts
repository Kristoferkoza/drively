import { buildPrintIsolation } from '@/lib/print/isolation';

// Typography and table rules apply on screen and in print so the preview
// matches the printed page; only chrome hiding and page-break control are
// scoped to `@media print`. Mirrors the documentation card (L26-DOC-03).
export const THEORY_SCHEDULE_PRINT_STYLES = `
[data-theory-schedule-root] {
  color: #111;
  background: #ffffff;
  font-family: Arial, sans-serif;
  font-size: 11pt;
  line-height: 1.4;
}

/* The sheet is white in both app themes (QA-DESIGN-003), so its muted text
   must be too: the light theme's --muted-foreground value, not the darker
   token the dark theme would otherwise substitute against this same white. */
[data-theory-schedule-root] .text-muted-foreground {
  color: #4b5563;
}

[data-theory-schedule-root] table {
  width: 100%;
  border-collapse: collapse;
}

[data-theory-schedule-root] th,
[data-theory-schedule-root] td {
  border: 1px solid #999;
  padding: 4pt 6pt;
  text-align: left;
  vertical-align: top;
}

@media print {
  ${buildPrintIsolation('data-theory-schedule-root')}

  [data-theory-schedule-print-chrome] {
    display: none !important;
  }

  [data-theory-schedule-root] thead {
    display: table-header-group;
  }

  [data-theory-schedule-root] tr {
    break-inside: avoid;
  }

  @page {
    margin: 14mm;
  }
}
`;
