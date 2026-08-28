import { readdirSync } from 'fs';
import { join } from 'path';

/**
 * Expo Router builds its route tree with `require.context` over `app/`, which
 * pulls in *every* file there, test files included. A test imports
 * `@testing-library/react-native`, that imports node's `console`, and Metro
 * dies on it: the bundle cannot be built at all, so nothing can be checked on
 * a device or an emulator.
 *
 * This happened once and cost every mobile QA session until it was found, so
 * the rule is pinned here rather than left to review. Tests for route modules
 * live in this folder and import the route across the boundary.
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
