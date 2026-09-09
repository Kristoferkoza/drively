import { buildPrintIsolation } from '@/lib/print/isolation';

// Typography applies on screen and in print so the preview matches the sheet
// the school hands over; only chrome hiding is scoped to `@media print`.
// Mirrors the other print sheets.
export const CERTIFICATE_PRINT_STYLES = `
[data-certificate-root] {
  color: #111;
  background: #ffffff;
  font-family: Arial, sans-serif;
  font-size: 11pt;
  line-height: 1.5;
}

[data-certificate-root] dt {
  font-size: 9pt;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

/* The sheet is white in both app themes, so its muted text
   must be too: the light theme's --muted-foreground value, not the darker
   token the dark theme would otherwise substitute against this same white. */
[data-certificate-root] .text-muted-foreground {
  color: #4b5563;
}

@media print {
  ${buildPrintIsolation('data-certificate-root')}

  [data-certificate-print-chrome] {
    display: none !important;
  }

  @page {
    margin: 14mm;
  }
}
`;
