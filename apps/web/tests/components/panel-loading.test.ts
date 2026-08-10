import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

/**
 * Every panel module says what is coming while it loads.
 *
 * There used to be one `loading.tsx` for the whole dashboard: a full-page
 * illustration of a car. Measured on 2026-08-09, it appeared on 3 of 3
 * navigations to every module and was then replaced by a dense layout that
 * resembled it in nothing, which is the jump `DESIGN.md` forbids ("loading bez
 * skakania layoutu").
 *
 * A module without its own `loading.tsx` falls back to that illustration, so the
 * list below is the guard: add a module, add its skeleton.
 */
const PANEL = join(
    process.cwd(),
    'src',
    'app',
    '(dashboard)',
    'szkoly',
    '[slug]',
);

// Directories under the school panel that are modules rather than plumbing.
const NOT_A_MODULE = new Set(['components', 'lib', 'shared', 'calendar']);

const read = (file: string): string =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Repo-local path built from the panel directory.
    readFileSync(file, 'utf8');

const modules = (): string[] =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Reads one fixed repo directory.
    readdirSync(PANEL, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .filter((name) => !name.startsWith('(') && !name.startsWith('['))
        .filter((name) => !NOT_A_MODULE.has(name))
        // A module is a directory that renders a page of its own.
        // eslint-disable-next-line security/detect-non-literal-fs-filename -- Repo-local path.
        .filter((name) => existsSync(join(PANEL, name, 'page.tsx')));

describe('the panel tells you what is loading', () => {
    const found = modules();

    it('finds the modules, so a silent zero cannot pass this file', () => {
        assert.ok(
            found.length >= 8,
            `expected the panel to have modules, found ${found.join(', ')}`,
        );
    });

    for (const name of found) {
        it(`${name} has its own loading screen`, () => {
            const file = join(PANEL, name, 'loading.tsx');
            assert.ok(
                // eslint-disable-next-line security/detect-non-literal-fs-filename -- Repo-local path.
                existsSync(file),
                `${name} falls back to the shared illustration; give it a skeleton`,
            );
        });

        it(`${name} names the wait in text, not only in shapes`, () => {
            const file = join(PANEL, name, 'loading.tsx');
            // eslint-disable-next-line security/detect-non-literal-fs-filename -- Repo-local path.
            if (!existsSync(file)) return;
            const source = read(file);

            // `PanelLoading` is what carries `role="status"` and the sr-only
            // sentence; a bare grid of blocks would be silent to a screen reader
            // and would break the rule that a loading state is named by text.
            assert.match(
                source,
                /<PanelLoading\s+label="[^"]{5,}"/,
                'wrap the skeleton in PanelLoading with a label',
            );
        });
    }

    it('keeps the shared illustration for routes that have no shape to mirror', () => {
        const shared = join(
            process.cwd(),
            'src',
            'app',
            '(dashboard)',
            'loading.tsx',
        );
        // eslint-disable-next-line security/detect-non-literal-fs-filename -- Repo-local path.
        assert.ok(existsSync(shared), 'the dashboard fallback is still needed');
    });
});
