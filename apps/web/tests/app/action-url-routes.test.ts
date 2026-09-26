import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

// Literal paths relative to the runner's cwd (`apps/web`). The list lives in the
// backend so its own test, which cannot see this app, reads the same file.
const ROUTES_FILE = '../backend/tests/web_routes.json';
const APP_DIR = 'src/app';

const DYNAMIC = '*';

/* eslint-disable security/detect-non-literal-fs-filename -- The test walks repo-local paths it builds from a literal root. */
const collectPages = (dir: string, segments: string[], pages: string[][]) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
            const { name } = entry;
            if (name.startsWith('_') || name.startsWith('@')) continue;
            const isGroup = name.startsWith('(') && name.endsWith(')');
            const segment = name.startsWith('[') ? DYNAMIC : name;
            collectPages(
                join(dir, name),
                isGroup ? segments : [...segments, segment],
                pages,
            );
        } else if (entry.name === 'page.tsx') {
            pages.push(segments);
        }
    }
    return pages;
};

/* eslint-enable security/detect-non-literal-fs-filename */

const PAGES = collectPages(APP_DIR, [], []);

// A literal may land on a dynamic page (a tab name on `[tab]`); a placeholder
// needs a dynamic segment, because a fixed page would not take any value.
const isServedBy = (template: string[], page: string[]) =>
    template.length === page.length &&
    template.every((segment, index) =>
        segment.startsWith('{')
            ? page.at(index) === DYNAMIC
            : page.at(index) === segment || page.at(index) === DYNAMIC,
    );

const templates = JSON.parse(readFileSync(ROUTES_FILE, 'utf8')) as string[];

describe('web routes a backend action link may open', () => {
    it('are all pages this app serves', () => {
        const missing = templates.filter((template) => {
            const segments = template.split('/').slice(1).filter(Boolean);
            return !PAGES.some((page) => isServedBy(segments, page));
        });

        assert.deepEqual(missing, []);
    });

    it('catches a route the app does not have', () => {
        assert.equal(
            PAGES.some((page) =>
                isServedBy(['strefa-kierowcy', 'moje-zgloszenia'], page),
            ),
            false,
        );
    });
});
