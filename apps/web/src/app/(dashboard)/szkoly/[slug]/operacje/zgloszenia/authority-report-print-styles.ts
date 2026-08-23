import { buildPrintIsolation } from '@/lib/print/isolation';

// The panel chrome disappears in print so the sheet the school files carries
// only the document (mirrors L26-DOC-03 and L26-TEO-03).
//
// Isolation keys off `data-authority-report-document`, not the per-section
// `data-authority-report-root`: the starosta page holds four sections and
// absolutely positioning each of them would stack all four on the first page.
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

  /* The on-screen container scrolls a wide table horizontally (rule A2); a
     sheet of paper has nothing to scroll, so that same overflow just clips
     the last column with no mark that anything is missing (QA-DESIGN-023).
     Printing gives the scroll up in favour of wrapping instead. */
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
