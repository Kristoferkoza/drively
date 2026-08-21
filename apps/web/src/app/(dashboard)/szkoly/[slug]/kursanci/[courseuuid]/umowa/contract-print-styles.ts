import { buildPrintIsolation } from '@/lib/print/isolation';

// Typography applies on screen and in print so the preview matches the sheet
// both sides sign. Mirrors L26-DOC-07.
export const CONTRACT_PRINT_STYLES = `
[data-contract-root] {
  color: #111;
  background: #ffffff;
  font-family: Arial, sans-serif;
  font-size: 11pt;
  line-height: 1.5;
}

/* The sheet is white in both app themes (QA-DESIGN-003), so its muted text
   must be too: the light theme's --muted-foreground value, not the darker
   token the dark theme would otherwise substitute against this same white. */
[data-contract-root] .text-muted-foreground {
  color: #4b5563;
}

[data-contract-root] table {
  width: 100%;
  border-collapse: collapse;
}

[data-contract-root] th,
[data-contract-root] td {
  border: 1px solid #999;
  padding: 4pt 6pt;
  text-align: left;
}

@media print {
  ${buildPrintIsolation('data-contract-root')}

  [data-contract-print-chrome] {
    display: none !important;
  }

  [data-contract-root] tr {
    break-inside: avoid;
  }

  @page {
    margin: 14mm;
  }
}
`;
