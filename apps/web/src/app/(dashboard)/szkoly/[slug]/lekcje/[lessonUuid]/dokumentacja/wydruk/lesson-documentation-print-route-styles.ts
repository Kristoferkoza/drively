import { LESSON_DOCUMENTATION_PRINT_STYLES } from '../../../nadchodzace/components/lesson-documentation/lesson-documentation-print-styles';

export const LESSON_DOCUMENTATION_PRINT_ROUTE_STYLES = `
@media screen {
  .lesson-documentation-print-page-document {
    color: #111;
    background: #ffffff;
    font-family: Arial, sans-serif;
    font-size: 11pt;
    line-height: 1.4;
  }

  .lesson-documentation-print-page-document h2,
  .lesson-documentation-print-page-document h3,
  .lesson-documentation-print-page-document p {
    margin: 0;
  }

  .lesson-documentation-print-page-document h2 {
    border-bottom: 1px solid #333;
    font-size: 13pt;
    margin-bottom: 8pt;
    padding-bottom: 4pt;
  }

  .lesson-documentation-print-page-document h2[data-lesson-documentation-title] {
    border-bottom: none;
    font-size: 18pt;
    margin-bottom: 6pt;
    padding-bottom: 0;
  }

  .lesson-documentation-print-page-document h3 {
    font-size: 11pt;
    margin-bottom: 4pt;
  }

  .lesson-documentation-print-page-document .print-header,
  .lesson-documentation-print-page-document .print-section {
    margin-bottom: 14pt;
  }

  .lesson-documentation-print-page-document .print-note {
    border: 1px solid #333;
    margin-top: 8pt;
    padding: 6pt;
  }

  .lesson-documentation-print-page-document .print-rows {
    display: grid;
    gap: 0;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin: 0;
  }

  .lesson-documentation-print-page-document .print-row {
    border-bottom: 1px solid #ccc;
    display: grid;
    gap: 4pt;
    grid-template-columns: 42% 58%;
    padding: 4pt 0;
  }

  .lesson-documentation-print-page-document .print-row dt {
    font-weight: 700;
  }

  .lesson-documentation-print-page-document .print-row dd {
    margin: 0;
  }

  .lesson-documentation-print-page-document table {
    border-collapse: collapse;
    width: 100%;
  }

  .lesson-documentation-print-page-document th,
  .lesson-documentation-print-page-document td {
    border: 1px solid #333;
    padding: 5pt;
    text-align: left;
    vertical-align: top;
  }

  .lesson-documentation-print-page-document th {
    font-weight: 700;
  }
}

/* A phone screen gets one column and each label above its value; paper keeps the grid. */
@media screen and (max-width: 639px) {
  .lesson-documentation-print-page-document .print-rows,
  .lesson-documentation-print-page-document .print-row {
    gap: 0;
    grid-template-columns: 1fr;
  }
}

${LESSON_DOCUMENTATION_PRINT_STYLES}
`;
