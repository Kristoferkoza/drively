import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { getFinancePayoutStatusLabel } from '@/app/(dashboard)/szkoly/[slug]/finanse/lib/settlement-labels';

/* eslint-disable security/detect-non-literal-fs-filename -- The test walks repo-local paths it builds from a literal root. */

// Literal path relative to the runner's cwd (`apps/web`).
const FINANCE_DIR = 'src/app/(dashboard)/szkoly/[slug]/finanse';

const sourcesSaying = (pattern: RegExp) =>
    readdirSync(FINANCE_DIR, { recursive: true, encoding: 'utf8' })
        .filter((file) => /\.tsx?$/.test(file))
        .map((file) => join(FINANCE_DIR, file))
        .filter((file) => pattern.test(readFileSync(file, 'utf8')));

describe('"oczekujące" on the finance screens', () => {
    it('names one field, the net amount no payout covers yet', () => {
        const files = sourcesSaying(/oczekuj/i).map((file) =>
            file.replaceAll('\\', '/'),
        );

        assert.deepEqual(files.sort(), [
            `${FINANCE_DIR}/components/finance-settlement-card/SettlementMetricGrid.tsx`,
            `${FINANCE_DIR}/components/settlements/SettlementSummaryCards.tsx`,
        ]);
        for (const file of files) {
            assert.match(
                readFileSync(file, 'utf8'),
                /label[=:]\s*['"]Oczekujące['"](?:(?!label)[\s\S])*?settlement\.providerPendingAmount/,
            );
        }
    });

    it('calls a scheduled payout what the tile it is counted in calls it', () => {
        assert.equal(getFinancePayoutStatusLabel('PENDING'), 'Zaplanowana');
    });
});

/* eslint-enable security/detect-non-literal-fs-filename */
