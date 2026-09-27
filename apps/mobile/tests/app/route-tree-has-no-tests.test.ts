import { readdirSync } from 'fs';
import { join } from 'path';

/**
 * Expo Router pulls every file under `app/` into the bundle, tests included, and a test's
 * imports break Metro, so no build runs at all. Tests for route modules live in this folder
 * and import the route across the boundary.
 */
const ROUTE_TREE = join(__dirname, '..', '..', 'app');

const testFilesUnder = (directory: string): string[] =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const full = join(directory, entry.name);
        if (entry.isDirectory()) return testFilesUnder(full);
        return /\.test\.[jt]sx?$/.test(entry.name) ? [full] : [];
    });

describe('the Expo Router route tree', () => {
    it('holds no test files, because require.context would bundle them', () => {
        expect(testFilesUnder(ROUTE_TREE)).toEqual([]);
    });
});
