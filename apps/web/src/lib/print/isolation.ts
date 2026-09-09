// The `(dashboard)` layout is an `h-screen` flex with an inner `overflow-auto`
// container, so without isolation the browser prints the navigation and clips the
// document to one viewport: the scroll container bounds the printable box.
export const buildPrintIsolation = (rootAttribute: string) => `
  body * {
    visibility: hidden !important;
  }

  [${rootAttribute}],
  [${rootAttribute}] * {
    visibility: visible !important;
  }

  [${rootAttribute}] {
    background: #fff !important;
    border: 0 !important;
    box-shadow: none !important;
    display: block !important;
    left: 0;
    padding: 0;
    position: absolute !important;
    top: 0;
    width: 100%;
  }
`;
