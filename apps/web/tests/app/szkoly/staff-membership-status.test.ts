import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    getMembershipStatusActionCopy,
    getMembershipStatusDescription,
    getMembershipStatusPresentation,
    getReachableMembershipStatusTargets,
} from '@/app/(dashboard)/szkoly/[slug]/pracownicy/lib/membership-status';
import type { MembershipStatus } from '@/app/(dashboard)/szkoly/[slug]/pracownicy/lib/schemas';
import { getPermissionLabel } from '@/lib/work-permissions';

describe('staff membership status transitions (QA-WEB-037)', () => {
    it('offers suspend and revoke from an active membership', () => {
        assert.deepEqual(getReachableMembershipStatusTargets('active'), [
            'suspended',
            'revoked',
        ]);
    });

    it('offers restore and revoke from a suspended membership', () => {
        assert.deepEqual(getReachableMembershipStatusTargets('suspended'), [
            'active',
            'revoked',
        ]);
    });

    it('offers nothing from a revoked membership, it is terminal', () => {
        assert.deepEqual(getReachableMembershipStatusTargets('revoked'), []);
    });

    it('offers nothing from the states a membership only starts in', () => {
        assert.deepEqual(getReachableMembershipStatusTargets('invited'), []);
        assert.deepEqual(getReachableMembershipStatusTargets('pending'), []);
    });

    it('gives every reachable target its own confirmation copy', () => {
        const reachableTargets: MembershipStatus[] = [
            'active',
            'suspended',
            'revoked',
        ];

        for (const target of reachableTargets) {
            const copy = getMembershipStatusActionCopy(target);
            assert.ok(copy.buttonLabel.length > 0);
            assert.ok(copy.dialogDescription.length > 0);
        }
    });

    it('marks suspend and revoke as destructive, restore as not', () => {
        assert.equal(
            getMembershipStatusActionCopy('suspended').destructive,
            true,
        );
        assert.equal(
            getMembershipStatusActionCopy('revoked').destructive,
            true,
        );
        assert.equal(
            getMembershipStatusActionCopy('active').destructive,
            false,
        );
    });

    it('paints only the revoke button red, since a suspension can be restored', () => {
        assert.deepEqual(
            (['active', 'suspended', 'revoked'] as const).map(
                (target) => getMembershipStatusActionCopy(target).buttonVariant,
            ),
            ['outline', 'outline', 'destructive-outline'],
        );
    });

    it('refuses copy for a target this screen never offers', () => {
        assert.throws(() => getMembershipStatusActionCopy('invited'));
        assert.throws(() => getMembershipStatusActionCopy('pending'));
    });

    it('gives every status a label and a badge tone', () => {
        assert.equal(
            getMembershipStatusPresentation('active').variant,
            'success',
        );
        assert.equal(
            getMembershipStatusPresentation('suspended').variant,
            'warning',
        );
        assert.equal(
            getMembershipStatusPresentation('revoked').variant,
            'destructive',
        );
    });

    it('tells a reader who cannot change the status who can', () => {
        assert.equal(
            getMembershipStatusDescription('active', false),
            `Status zmienia osoba z uprawnieniem „${getPermissionLabel('canManageStaffPermissions')}”, zwykle właściciel szkoły.`,
        );
        assert.match(
            getMembershipStatusDescription('active', true),
            /^Zmiana obowiązuje od razu/,
        );
        assert.match(
            getMembershipStatusDescription('revoked', false),
            /nie da się go przywrócić/,
        );
    });
});

describe('staff list status column', () => {
    it('shows the five membership states apart, as the card does', () => {
        const labels = (
            ['invited', 'pending', 'active', 'suspended', 'revoked'] as const
        ).map((status) => getMembershipStatusPresentation(status).label);

        assert.deepEqual(labels, [
            'Zaproszony',
            'Oczekujący',
            'Aktywny',
            'Zawieszony',
            'Dostęp zakończony',
        ]);
    });

    it('reads membershipStatus, not the collapsed isActive flag', () => {
        const columns = readFileSync(
            'src/app/(dashboard)/szkoly/[slug]/pracownicy/components/columns.tsx',
            'utf8',
        );
        assert.match(
            columns,
            /getMembershipStatusPresentation\(\s*row\.membershipStatus,?\s*\)/,
        );
        assert.doesNotMatch(columns, /row\.isActive/);
    });
});
