import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

/**
 * An address is written once, in the registry that owns it.
 *
 * A hardcoded href cannot be checked, and the consent that linked to a page
 * nobody had written proved it on the only path money flows through. The two
 * registries (`src/lib/routes` for pages and the web's own handlers,
 * `src/server/api-paths` for the backend) are the single place an address is
 * spelled, and this fails the moment a literal comes back somewhere else.
 *
 * The list of guarded prefixes is read out of the registries themselves, so a
 * new route is guarded the day it is added and nothing here needs updating.
 */
const SRC = path.join(process.cwd(), 'src');
const ROUTES_DIR = path.join(SRC, 'lib', 'routes');
const API_PATHS_DIR = path.join(SRC, 'server', 'api-paths');

// Next resolves `config.matcher` statically, so the middleware cannot call a
// formatter: the one file allowed to spell an address out.
const ALLOWED_FILES = new Set([path.join(SRC, 'proxy.ts')]);

const sourceFiles = (dir: string): string[] =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the directory is a constant under the app's own src
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);

        if (entry.isDirectory()) return sourceFiles(full);

        return /\.tsx?$/.test(entry.name) ? [full] : [];
    });

const readFile = (file: string): string =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the path comes from the recursive walk above
    readFileSync(file, 'utf8');

// A comment quoting an address is prose about it, not a second place it is
// spelled, so the scan reads the code alone.
const withoutComments = (source: string): string =>
    source
        .split(/\n/)
        .filter((line) => !/^\s*(\/\/|\/?\*)/.test(line))
        .join(' ');

// Both factories register an address: `routePath` for the app's own routes,
// `apiPath` for the backend's.
const TEMPLATE = /(?:routePath|apiPath)\('(\/[^']*)'\)/g;

const registeredPrefixes = (): Set<string> => {
    const prefixes = new Set<string>();

    for (const file of [
        ...sourceFiles(ROUTES_DIR),
        ...sourceFiles(API_PATHS_DIR),
    ]) {
        for (const [, template] of readFile(file).matchAll(TEMPLATE)) {
            const [segment] = template.split('/').filter(Boolean);

            if (segment && !segment.includes('{')) prefixes.add(`/${segment}`);
        }
    }

    return prefixes;
};

const isGuarded = (value: string, prefixes: Set<string>): boolean =>
    [...prefixes].some(
        (prefix) => value === prefix || value.startsWith(`${prefix}/`),
    );

const LITERAL = /(['"`])(\/[a-z0-9/-]*)/g;

describe('route literals', () => {
    it('spells every address in the registry that owns it', () => {
        const prefixes = registeredPrefixes();
        const offenders: string[] = [];

        assert.ok(
            prefixes.size > 10,
            'the prefix list is read from the registries and cannot be this short',
        );

        for (const file of sourceFiles(SRC)) {
            if (
                file.startsWith(ROUTES_DIR) ||
                file.startsWith(API_PATHS_DIR) ||
                ALLOWED_FILES.has(file)
            )
                continue;

            for (const [match, , value] of withoutComments(
                readFile(file),
            ).matchAll(LITERAL)) {
                if (!isGuarded(value, prefixes)) continue;

                offenders.push(`${path.relative(SRC, file)}: ${match.trim()}`);
            }
        }

        assert.deepEqual(
            offenders,
            [],
            `an address belongs in src/lib/routes or src/server/api-paths, not in a call site:\n${offenders.join('\n')}`,
        );
    });
});
