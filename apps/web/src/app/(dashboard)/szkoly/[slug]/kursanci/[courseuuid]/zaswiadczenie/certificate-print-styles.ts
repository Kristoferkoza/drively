// Typography applies on screen and in print so the preview matches the sheet
// the school hands over; only chrome hiding is scoped to `@media print`.
// Mirrors L26-DOC-03 and L26-TEO-03.
export const CERTIFICATE_PRINT_STYLES = `
[data-certificate-root] {
  color: #111;
  font-family: Arial, sans-serif;
  font-size: 11pt;
  line-height: 1.5;
}

[data-certificate-root] dt {
  font-size: 9pt;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

@media print {
  [data-certificate-print-chrome] {
    display: none !important;
  }

  [data-certificate-root] {
    margin: 0;
    border: none;
    break-inside: avoid;
  }
}
`;
