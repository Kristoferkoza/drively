import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    OPERATIONS_INBOX_EVENT_TYPE_LABELS,
    getOperationsInboxBadgeVariant,
    getOperationsInboxEventTypeLabel,
    groupOperationsInboxItemsByBucket,
    rawOperationsInboxResponseSchema,
} from '@/app/(dashboard)/szkoly/[uuid]/operacje/lib/operationsInboxSchemas';
import type { OperationsInboxItem } from '@/app/(dashboard)/szkoly/[uuid]/operacje/lib/operationsInboxSchemas';

const buildRawItem = (overrides: Record<string, unknown> = {}) => ({
    id: 'LESSON_DOCUMENTATION_MISSING:11111111-1111-1111-1111-111111111111',
    event_type: 'LESSON_DOCUMENTATION_MISSING',
    bucket: 'urgent',
    pilne: true,
    due_at: null,
    state_since: '2026-07-10T08:00:00+02:00',
    title: 'Brak dokumentacji jazdy',
    subject_type: 'lesson_official_entry',
    subject_uuid: '11111111-1111-1111-1111-111111111111',
    student: {
        uuid: '22222222-2222-2222-2222-222222222222',
        name: 'Jan Kowalski',
    },
    instructor: null,
    owner: null,
    ...overrides,
});

describe('operations inbox schema', () => {
    it('parses a valid full response', () => {
        const parsed = rawOperationsInboxResponseSchema.parse({
            items: [buildRawItem()],
            counts: {
                by_bucket: { urgent: 1 },
                by_type: { LESSON_DOCUMENTATION_MISSING: 1 },
                total: 1,
            },
        });

        assert.equal(parsed.items.length, 1);
        assert.equal(parsed.items[0].eventType, 'LESSON_DOCUMENTATION_MISSING');
        assert.equal(parsed.counts.total, 1);
    });

    it('parses an item with an unrecognized eventType/bucket instead of throwing', () => {
        const parsed = rawOperationsInboxResponseSchema.parse({
            items: [
                buildRawItem({
                    event_type: 'SOME_FUTURE_EVENT',
                    bucket: 'someday',
                }),
            ],
            counts: { by_bucket: {}, by_type: {}, total: 1 },
        });

        assert.equal(parsed.items[0].eventType, 'SOME_FUTURE_EVENT');
        assert.equal(parsed.items[0].bucket, 'someday');
    });

    it('returns the correct Polish label for each known event type', () => {
        for (const [eventType, label] of Object.entries(
            OPERATIONS_INBOX_EVENT_TYPE_LABELS,
        )) {
            assert.equal(getOperationsInboxEventTypeLabel(eventType), label);
        }
    });

    it('falls back to a non-crashing label for an unknown event type', () => {
        assert.equal(
            getOperationsInboxEventTypeLabel('UNKNOWN_EVENT'),
            'UNKNOWN_EVENT',
        );
    });

    it('returns destructive for pilne items and PRZETERMINOWANE bucket, secondary otherwise', () => {
        assert.equal(
            getOperationsInboxBadgeVariant({ pilne: true, bucket: 'DZIS' }),
            'destructive',
        );
        assert.equal(
            getOperationsInboxBadgeVariant({
                pilne: false,
                bucket: 'PRZETERMINOWANE',
            }),
            'destructive',
        );
        assert.equal(
            getOperationsInboxBadgeVariant({ pilne: false, bucket: 'POZNIEJ' }),
            'secondary',
        );
    });
});

describe('groupOperationsInboxItemsByBucket', () => {
    const buildItem = (id: string, bucket: string): OperationsInboxItem => ({
        id,
        eventType: 'LESSON_DOCUMENTATION_MISSING',
        bucket,
        pilne: false,
        dueAt: null,
        stateSince: new Date('2026-07-10T08:00:00+02:00'),
        title: `Sprawa ${id}`,
        subjectType: 'lesson_official_entry',
        subjectUuid: id,
        student: null,
        instructor: null,
        owner: null,
    });

    it('orders known buckets by fixed urgency regardless of input order', () => {
        const items = [
            buildItem('a', 'POZNIEJ'),
            buildItem('b', 'PRZETERMINOWANE'),
            buildItem('c', 'W_TYM_TYGODNIU'),
            buildItem('d', 'DZIS'),
        ];

        const groups = groupOperationsInboxItemsByBucket(items);

        assert.deepEqual(
            groups.map((group) => group.bucket),
            ['PRZETERMINOWANE', 'DZIS', 'W_TYM_TYGODNIU', 'POZNIEJ'],
        );
    });

    it('includes an unrecognized bucket in a trailing fallback group', () => {
        const items = [
            buildItem('a', 'DZIS'),
            buildItem('b', 'SOME_FUTURE_BUCKET'),
        ];

        const groups = groupOperationsInboxItemsByBucket(items);

        assert.equal(groups.length, 2);
        assert.equal(groups[1].bucket, 'SOME_FUTURE_BUCKET');
        assert.equal(groups[1].items.length, 1);
        assert.equal(groups[1].items[0].id, 'b');
    });

    it('omits groups for buckets with no matching items', () => {
        const items = [buildItem('a', 'DZIS')];

        const groups = groupOperationsInboxItemsByBucket(items);

        assert.equal(groups.length, 1);
        assert.equal(groups[0].bucket, 'DZIS');
    });
});
