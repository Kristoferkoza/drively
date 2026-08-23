/**
 * Sizes the way a person reads them, not the way a disk reports them.
 *
 * The download screen promises megabytes before anything is downloaded, so the
 * number has to be honest and legible: Polish uses a comma for the decimal
 * separator, and a figure like "437 MB" says more than "436,9 MB".
 */
export function formatBytes(bytes: number): string {
    if (bytes <= 0) {
        return '0 MB';
    }

    const megabytes = bytes / 1024 / 1024;
    if (megabytes < 1) {
        return 'mniej niż 1 MB';
    }
    if (megabytes < 1024) {
        return `${Math.round(megabytes)} MB`;
    }

    const gigabytes = megabytes / 1024;
    return `${gigabytes.toFixed(1).replace('.', ',')} GB`;
}
