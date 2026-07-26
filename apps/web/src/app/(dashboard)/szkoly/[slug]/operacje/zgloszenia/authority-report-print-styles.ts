// The panel chrome disappears in print so the sheet the school files carries
// only the document (mirrors L26-DOC-03 and L26-TEO-03).
export const AUTHORITY_REPORT_PRINT_STYLES = `
[data-authority-report-root] table {
  width: 100%;
  border-collapse: collapse;
}

[data-authority-report-root] th,
[data-authority-report-root] td {
  border: 1px solid #999;
  padding: 4pt 6pt;
  text-align: left;
}

@media print {
  [data-authority-report-chrome] {
    display: none !important;
  }

  [data-authority-report-root] {
    border: none;
    break-inside: avoid;
  }
}
`;
