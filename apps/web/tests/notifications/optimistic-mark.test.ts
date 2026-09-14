import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
    applyPendingMark,
    type NotificationsView,
} from '@/app/(dashboard)/powiadomienia/components/notifications-list/optimistic-mark';

/**
 * Marking a notification read is the one place in the product that shows a result
 * before the server confirms it, and until 2026-08-09 it was hand-rolled and had
 * no failure path at all: the undo ran only when the action *returned* an error,
 * so a dropped connection left a tile saying "read" over a row whose `read_at` was
 * still null, with its retry button unmounted and the sidebar badge disagreeing.
 *
 * It is `useOptimistic` now, which drops the layer below whatever the outcome, so
 * there is no undo to forget. These tests pin the layer itself.
 */
const view = (): NotificationsView => ({
    unreadCount: 2,
    sections: [
        {
            key: 'dzisiaj',
            title: 'Dzisiaj',
            items: [
                { uuid: 'a', read: false } as never,
                { uuid: 'b', read: true } as never,
            ],
        } as never,
        {
            key: 'wczesniej',
            title: 'Wcześniej',
            items: [{ uuid: 'c', read: false } as never],
        } as never,
    ],
});

const readFlags = (state: NotificationsView) =>
    state.sections.flatMap((section) =>
        section.items.map((item) => [item.uuid, item.read] as const),
    );

describe('the optimistic layer over the inbox', () => {
    it('marks the one that was tapped and leaves the rest alone', () => {
        const next = applyPendingMark(view(), { kind: 'one', uuid: 'a' });

        assert.deepEqual(readFlags(next), [
            ['a', true],
            ['b', true],
            ['c', false],
        ]);
        assert.equal(next.unreadCount, 1);
    });

    it('finds the tile in any section, not just the first', () => {
        const next = applyPendingMark(view(), { kind: 'one', uuid: 'c' });

        assert.deepEqual(readFlags(next), [
            ['a', false],
            ['b', true],
            ['c', true],
        ]);
    });

    it('marks everything and zeroes the counter', () => {
        const next = applyPendingMark(view(), { kind: 'all' });

        assert.deepEqual(
            readFlags(next).map(([, read]) => read),
            [true, true, true],
        );
        assert.equal(next.unreadCount, 0);
    });

    it('never drives the counter below zero', () => {
        const empty: NotificationsView = { ...view(), unreadCount: 0 };

        assert.equal(
            applyPendingMark(empty, { kind: 'one', uuid: 'a' }).unreadCount,
            0,
        );
    });

    it('does not mutate the state it was given', () => {
        const before = view();
        const snapshot = JSON.stringify(before);

        applyPendingMark(before, { kind: 'all' });

        assert.equal(JSON.stringify(before), snapshot);
    });
});

/**
 * Comments stripped before counting: the docstring in the hook explains the fix
 * and therefore names `router.refresh()`, which the first version of this file
 * counted as a third call and failed on.
 */
const withoutComments = (source: string): string =>
    source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '');

describe('the failure path exists at all', () => {
    const source = withoutComments(
        // eslint-disable-next-line security/detect-non-literal-fs-filename -- One fixed repo path, built from constants.
        readFileSync(
            join(
                process.cwd(),
                'src',
                'app',
                '(dashboard)',
                'powiadomienia',
                'components',
                'notifications-list',
                'use-notifications-list-state.ts',
            ),
            'utf8',
        ),
    );

    /*
     * The old code awaited the action with no try/catch, so a rejected promise
     * skipped the undo, the toast and everything else. That is the defect these
     * two assertions exist to stop from coming back.
     */
    it('catches a rejected action, not only one that returns an error', () => {
        const catches = (source.match(/\}\s*catch\b/g) ?? []).length;
        assert.ok(
            catches >= 2,
            `both mark handlers need a catch; found ${catches}`,
        );
    });

    it('asks the server what happened on every path, including failure', () => {
        const finallys = (source.match(/\}\s*finally\s*\{/g) ?? []).length;
        const refreshes = (source.match(/router\.refresh\(\)/g) ?? []).length;

        assert.ok(
            finallys >= 2,
            `expected a finally per handler, got ${finallys}`,
        );
        assert.equal(
            refreshes,
            finallys,
            'the refresh belongs in finally, so success and failure both end in server truth',
        );
    });

    it('never writes a locally computed number into the shared badge', () => {
        // The badge is cross-page state; a guessed count there outlives the page.
        const badgeCalls = [...source.matchAll(/updateUnreadBadge\(([^)]*)\)/g)]
            .map((match) => match[1].trim())
            .filter((argument) => argument.length > 0);

        assert.ok(
            badgeCalls.length > 0,
            'the badge is still updated somewhere',
        );
        for (const argument of badgeCalls) {
            assert.match(
                argument,
                /result\.unreadCount|nextUnreadCount/,
                `badge set from "${argument}"; only a server number belongs there`,
            );
        }
    });
});
