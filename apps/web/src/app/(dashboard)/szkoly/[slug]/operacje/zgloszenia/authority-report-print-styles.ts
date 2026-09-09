import { buildPrintIsolation } from '@/lib/print/isolation';

// Isolation keys off `data-authority-report-document`, not the per-section root:
// the starosta page holds four sections, and positioning each absolutely would
// stack all four on the first page.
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
  ${buildPrintIsolation('data-authority-report-document')}

  [data-authority-report-chrome] {
    display: none !important;
  }

  [data-authority-report-root] {
    background: #fff !important;
    border: none !important;
    box-shadow: none !important;
    padding: 0;
  }

  [data-authority-report-root] + [data-authority-report-root] {
    break-before: page;
  }

  [data-authority-report-root] thead {
    display: table-header-group;
  }

  [data-authority-report-root] tr {
    break-inside: avoid;
  }

  /* A sheet of paper has nothing to scroll, so the on-screen overflow would clip
     the last column with no mark that anything is missing. */
  [data-authority-report-root] [data-slot='table-container'] {
    overflow-x: visible;
  }

  [data-authority-report-root] th,
  [data-authority-report-root] td {
    white-space: normal;
    word-break: break-word;
  }

  @page {
    margin: 14mm;
  }
}
`;
