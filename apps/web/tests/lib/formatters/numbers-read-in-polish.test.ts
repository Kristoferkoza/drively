import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import {
    formatNumber,
    formatPracticeHours,
    formatRating,
} from '@/lib/formatters/number';
import {
    decimalNumberSchema,
    nullableDecimalNumberSchema,
} from '@/lib/schemas/transforms';

const sourceFiles = (directory: string): string[] =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) return sourceFiles(full);
        return /\.tsx?$/.test(entry.name) ? [full] : [];
    });

// A Decimal arrives as "1.50"; printed as it came, the register, the certificate
// and the contract read "1.5" and "30.00" where Polish writes "1,5" and "30".
describe('numbers read in Polish', () => {
    it('turns the Decimal text into a number a formatter can print', () => {
        assert.equal(decimalNumberSchema.parse('12.00'), 12);
        assert.equal(nullableDecimalNumberSchema.parse(null), null);
        assert.equal(
            formatPracticeHours(decimalNumberSchema.parse('1.50')),
            '1,5 godz.',
        );
    });

    it('prints a fraction with a comma', () => {
        assert.equal(formatNumber(645.5), '645,5');
        assert.equal(formatRating(4.0625, { fractionDigits: 2 }), '4,06');
    });

    it('never says "jazdek"', () => {
        const offenders = sourceFiles('src').filter((file) =>
            readFileSync(file, 'utf8').includes('jazdek'),
        );
        assert.deepEqual(offenders, []);
    });
});
