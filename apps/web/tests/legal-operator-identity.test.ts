import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import { OPERATOR_ADDRESS, OPERATOR_NAME } from '@/lib/brand';

/**
 * A legal document names the operator, and it names them from one place.
 *
 * Both the terms and the privacy policy shipped for months rendering the string
 * `[ pełna nazwa podmiotu, adres siedziby, NIP ]` to every reader, next to a
 * sentence promising the details before the production launch. Nobody noticed,
 * because a placeholder reads like prose until you look for it (LEGAL-01).
 *
 * Two guards, and the second is the one that lasts. The first fails on a blank
 * left to fill in. The second fails on a document that spells the name or the
 * address out itself: the day this becomes a company, one edit to `brand.ts`
 * has to be the whole change, and a hard-coded copy somewhere else is how a
 * document ends up naming a person who no longer operates anything.
 */
const LEGAL_ROOT = path.join(process.cwd(), 'src', 'app', '(landing)');

// A blank to fill in, in the two shapes this repository has used: square
// brackets around a Polish instruction, and the promise that follows one.
const PLACEHOLDER =
    /\[\s*(pełna nazwa|nazwa podmiotu|adres siedziby|do uzupełnienia|TODO)/i;
// `[\s\S]` rather than the dotAll flag: the test tsconfig targets below es2018
// and rejects `/s`, and the promise is routinely broken across two JSX lines.
const DEFERRAL =
    /(dane rejestrowe|dane Operatora)[\s\S]{0,60}(zostaną uzupełnione|uzupełnimy)/i;

const legalContentFiles = (): string[] =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- LEGAL_ROOT is a constant under this repository, not input.
    readdirSync(LEGAL_ROOT, { withFileTypes: true, recursive: true })
        .filter((entry) => entry.isFile() && entry.name === 'content.tsx')
        .map((entry) => path.join(entry.parentPath, entry.name));

const relative = (file: string): string =>
    path.relative(process.cwd(), file).split(path.sep).join('/');

describe('legal documents name the operator from one place', () => {
    it('finds the legal documents at all', () => {
        // A glob that silently matches nothing is a green test that checks
        // nothing, which is the failure this whole file exists to prevent.
        assert.ok(
            legalContentFiles().length >= 2,
            `expected at least the terms and the privacy policy under ${relative(LEGAL_ROOT)}`,
        );
    });

    it('leaves no blank for somebody to fill in later', () => {
        for (const file of legalContentFiles()) {
            // eslint-disable-next-line security/detect-non-literal-fs-filename -- the path is this repository's own tree, not input.
            const source = readFileSync(file, 'utf8');
            assert.ok(
                !PLACEHOLDER.test(source),
                `${relative(file)} still renders a placeholder to the reader; put the value in src/lib/brand.ts and read it from there`,
            );
            assert.ok(
                !DEFERRAL.test(source),
                `${relative(file)} still promises the operator's details later; the details exist now, so state them`,
            );
        }
    });

    it('spells the operator out nowhere but brand.ts', () => {
        for (const file of legalContentFiles()) {
            // eslint-disable-next-line security/detect-non-literal-fs-filename -- the path is this repository's own tree, not input.
            const source = readFileSync(file, 'utf8');
            for (const literal of [OPERATOR_NAME, OPERATOR_ADDRESS]) {
                assert.ok(
                    !source.includes(literal),
                    `${relative(file)} hard-codes the operator identity; import OPERATOR_IDENTITY from src/lib/brand.ts instead`,
                );
            }
        }
    });
});
