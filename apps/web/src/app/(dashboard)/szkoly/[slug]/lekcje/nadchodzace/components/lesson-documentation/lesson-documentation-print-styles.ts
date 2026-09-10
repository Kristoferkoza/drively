export const LESSON_DOCUMENTATION_PRINT_STYLES = `
@media print {
  body * {
    visibility: hidden !important;
  }

  .lesson-documentation-print-root,
  .lesson-documentation-print-root * {
    visibility: visible !important;
  }

  .lesson-documentation-print-root {
    background: #fff !important;
    color: #111 !important;
    border: 0 !important;
    box-shadow: none !important;
    display: block !important;
    font-family: Arial, sans-serif;
    font-size: 11pt;
    left: 0;
    line-height: 1.4;
    padding: 0;
    position: absolute !important;
    top: 0;
    width: 100%;
  }

  .lesson-documentation-print-root h2,
  .lesson-documentation-print-root h3,
  .lesson-documentation-print-root p {
    margin: 0;
  }

  .lesson-documentation-print-root h2 {
    border-bottom: 1px solid #333;
    font-size: 13pt;
    margin-bottom: 8pt;
    padding-bottom: 4pt;
  }

  .lesson-documentation-print-root h2[data-lesson-documentation-title] {
    border-bottom: none;
    font-size: 18pt;
    margin-bottom: 6pt;
    padding-bottom: 0;
  }

  .lesson-documentation-print-root h3 {
    font-size: 11pt;
    margin-bottom: 4pt;
  }

  .lesson-documentation-print-root .print-header,
  .lesson-documentation-print-root .print-section {
    break-inside: avoid;
    margin-bottom: 14pt;
  }

  .lesson-documentation-print-root .print-note {
    border: 1px solid #333;
    margin-top: 8pt;
    padding: 6pt;
  }

  .lesson-documentation-print-root .print-rows {
    display: grid;
    gap: 0;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin: 0;
  }

  .lesson-documentation-print-root .print-row {
    border-bottom: 1px solid #ccc;
    display: grid;
    gap: 4pt;
    grid-template-columns: 42% 58%;
    padding: 4pt 0;
  }

  .lesson-documentation-print-root .print-row dt {
    font-weight: 700;
  }

  .lesson-documentation-print-root .print-row dd {
    margin: 0;
  }

  .lesson-documentation-print-root table {
    border-collapse: collapse;
    width: 100%;
  }

  .lesson-documentation-print-root th,
  .lesson-documentation-print-root td {
    border: 1px solid #333;
    padding: 5pt;
    text-align: left;
    vertical-align: top;
  }

  .lesson-documentation-print-root th {
    font-weight: 700;
  }

  @page {
    margin: 14mm;
  }
}
`;
