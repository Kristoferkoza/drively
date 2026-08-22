import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

// QA-SEO-002. Two article page types called `publicPageMetadata({ ... })`
// without a `canonical` field, the one field that is optional in
// `lib/seo/metadata.ts` and therefore the one nothing forces a caller to
// remember. This is the cheap half of the fix: it scans every public page
// for the same omission the audit found by hand, so a new page cannot bring
// it back unnoticed. The e2e counterpart reads the served `<head>`.

const APP_DIR = join(process.cwd(), 'src', 'app');
const CALL_PATTERN = /publicPageMetadata\((\{)/g;

function findPageFiles(dir: string): string[] {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- dir walks from APP_DIR, a compile-time constant, never from a request
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) return findPageFiles(full);
        return entry.name === 'page.tsx' ? [full] : [];
    });
}

/** The object literal `publicPageMetadata({ ... })` closes with, matched by
 * brace depth rather than a fixed lookahead: a long `description` template
 * literal easily pushes a later `canonical:` field past any fixed window. */
function findObjectLiteralEnd(source: string, openBraceIndex: number): number {
    let depth = 0;
    for (let index = openBraceIndex; index < source.length; index += 1) {
        const char = source.charAt(index);
        if (char === '{') depth += 1;
        if (char === '}') {
            depth -= 1;
            if (depth === 0) return index;
        }
    }
    return source.length;
}

function callSitesMissingCanonical(source: string): number[] {
    const missing: number[] = [];
    let match: RegExpExecArray | null;
    CALL_PATTERN.lastIndex = 0;
    while ((match = CALL_PATTERN.exec(source))) {
        const openBraceIndex = match.index + match[0].length - 1;
        const closeBraceIndex = findObjectLiteralEnd(source, openBraceIndex);
        const body = source.slice(openBraceIndex, closeBraceIndex + 1);
        if (!/\bcanonical\b/.test(body)) {
            const line = source.slice(0, match.index).split('\n').length;
            missing.push(line);
        }
    }
    return missing;
}

function readPage(file: string): string {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- file comes from findPageFiles' own directory walk under APP_DIR, never from a request
    return readFileSync(file, 'utf8');
}

describe('publicPageMetadata call sites', () => {
    const pages = findPageFiles(APP_DIR).map((file) => ({
        file,
        source: readPage(file),
    }));
    const callers = pages.filter(({ source }) =>
        source.includes('publicPageMetadata('),
    );

    it('always pass a canonical address', () => {
        const offenders = callers.flatMap(({ file, source }) =>
            callSitesMissingCanonical(source).map(
                (line) => `${file.replace(process.cwd(), '')}:${line}`,
            ),
        );

        assert.deepEqual(
            offenders,
            [],
            `publicPageMetadata() called without canonical: ${offenders.join(', ')}`,
        );
    });

    it('guards a real call site, so a rewritten helper name cannot go unnoticed', () => {
        assert.ok(
            callers.length >= 20,
            `expected at least 20 files calling publicPageMetadata(), found ${callers.length}`,
        );
    });
});
