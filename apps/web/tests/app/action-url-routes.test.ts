import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { COMPLAINT_STATUS_PARAM } from '@/app/(dashboard)/platnosci/reklamacje/components/complaint-admin-helpers';
import { driverZoneFilterParsers } from '@/app/(dashboard)/strefa-kierowcy/lib/searchParams';

// Literal paths relative to the runner's cwd (`apps/web`). The list lives in the
// backend so its own test, which cannot see this app, reads the same file.
const ROUTES_FILE = '../backend/tests/web_routes.json';
const APP_DIR = 'src/app';

const DYNAMIC = '*';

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

const entries = JSON.parse(readFileSync(ROUTES_FILE, 'utf8')) as string[];
const templates = entries.map((entry) => entry.split('?')[0] ?? entry);

// The parameters each page reads, taken from the code that reads them, so a
// rename on either side leaves a declared name no page understands.
const PAGE_PARAMS: Record<string, readonly string[]> = {
    '/platnosci/reklamacje': [COMPLAINT_STATUS_PARAM],
    '/strefa-kierowcy/aktualnosci': Object.keys(driverZoneFilterParsers),
};

const unreadParams = (entry: string) => {
    const [template = '', query = ''] = entry.split('?');
    const read = PAGE_PARAMS[template] ?? [];
    return query
        .split('&')
        .filter((name) => name && !read.includes(name))
        .map((name) => `${template}?${name}`);
};

describe('web routes a backend action link may open', () => {
    it('are all pages this app serves', () => {
        const missing = templates.filter((template) => {
            const segments = template.split('/').slice(1).filter(Boolean);
            return !PAGES.some((page) => isServedBy(segments, page));
        });

        assert.deepEqual(missing, []);
    });

    it('carry only query parameters their page reads', () => {
        assert.deepEqual(entries.flatMap(unreadParams), []);
    });

    it('catches a query parameter the page does not read', () => {
        assert.deepEqual(unreadParams('/platnosci/reklamacje?stan'), [
            '/platnosci/reklamacje?stan',
        ]);
        assert.deepEqual(unreadParams('/profil/platnosci?status'), [
            '/profil/platnosci?status',
        ]);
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
