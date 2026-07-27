/**
 * Print isolation for documents rendered inside the dashboard shell.
 *
 * The `(dashboard)` layout is an `h-screen` flex with an inner `overflow-auto`
 * container. Without isolation the browser prints the sidebar and bottom
 * navigation onto the document and clips it to roughly one viewport, because
 * the scroll container — not the page — bounds the printable box. Hiding
 * everything but the document root and lifting that root out of the scroll
 * container is what keeps a multi-page document whole.
 *
 * Every print stylesheet under `(dashboard)` includes this inside its
 * `@media print` block, keyed off the `data-*-root` attribute the document
 * already exposes.
 */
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
