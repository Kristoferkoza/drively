import { buildPrintIsolation } from '@/lib/print/isolation';

// Typography and table rules are unscoped so the preview matches the printed
// page; only chrome-hiding and page-break control sit in `@media print`.
export const ENROLLMENT_DOCUMENTATION_CARD_PRINT_STYLES = `
[data-enrollment-documentation-card-root] {
  color: #111;
  background: #ffffff;
  font-family: Arial, sans-serif;
  font-size: 11pt;
  line-height: 1.4;
}

[data-enrollment-documentation-card-root] h2,
[data-enrollment-documentation-card-root] p {
  margin: 0;
}

[data-enrollment-documentation-card-root] h2 {
  border-bottom: 1px solid #333;
  font-size: 13pt;
  margin-bottom: 8pt;
  padding-bottom: 4pt;
}

[data-enrollment-documentation-card-root] h2[data-enrollment-documentation-card-title] {
  border-bottom: none;
  font-size: 18pt;
  margin-bottom: 6pt;
  padding-bottom: 0;
}

[data-enrollment-documentation-card-root] .print-header,
[data-enrollment-documentation-card-root] .print-section,
[data-enrollment-documentation-card-root] [data-enrollment-documentation-card-warnings] {
  margin-bottom: 14pt;
}

[data-enrollment-documentation-card-root] [data-enrollment-documentation-card-warnings] {
  border: 1px solid #333;
  padding: 8pt;
}

[data-enrollment-documentation-card-root] .print-rows {
  display: grid;
  gap: 0;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin: 0;
}

[data-enrollment-documentation-card-root] .print-row {
  border-bottom: 1px solid #ccc;
  display: grid;
  gap: 4pt;
  grid-template-columns: 42% 58%;
  padding: 4pt 0;
}

[data-enrollment-documentation-card-root] .print-row dt {
  font-weight: 700;
}

[data-enrollment-documentation-card-root] table {
  border-collapse: collapse;
  width: 100%;
}

[data-enrollment-documentation-card-root] th,
[data-enrollment-documentation-card-root] td {
  border: 1px solid #333;
  padding: 5pt;
  text-align: left;
  vertical-align: top;
}

[data-enrollment-documentation-card-root] th {
  font-weight: 700;
}

@media print {
  ${buildPrintIsolation('data-enrollment-documentation-card-root')}

  [data-enrollment-documentation-card-root] .print-header,
  [data-enrollment-documentation-card-root] .print-section,
  [data-enrollment-documentation-card-root] [data-enrollment-documentation-card-warnings] {
    break-inside: avoid;
  }

  [data-enrollment-documentation-card-root] thead {
    display: table-header-group;
  }

  [data-enrollment-documentation-card-root] tr {
    break-inside: avoid;
  }

  @page {
    margin: 14mm;
  }
}
`;
