import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    OPERATIONS_INBOX_EVENT_TYPE_LABELS,
    getOperationsInboxBadgeVariant,
    getOperationsInboxEventTypeLabel,
    groupOperationsInboxItemsByBucket,
    rawOperationsInboxResponseSchema,
} from '@/app/(dashboard)/szkoly/[slug]/operacje/lib/schemas';
import type { OperationsInboxItem } from '@/app/(dashboard)/szkoly/[slug]/operacje/lib/schemas';

const buildRawItem = (overrides: Record<string, unknown> = {}) => ({
    id: 'LESSON_DOCUMENTATION_MISSING:11111111-1111-1111-1111-111111111111',
    event_type: 'LESSON_DOCUMENTATION_MISSING',
    bucket: 'urgent',
    urgent: true,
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
    vehicle: null,
    ...overrides,
});

describe('operations inbox schema', () => {
    it('parses a valid full response', () => {
        const parsed = rawOperationsInboxResponseSchema.parse({
            items: [buildRawItem()],
            counts: {
                by_bucket: [{ bucket: 'urgent', count: 1 }],
                by_type: [
                    { event_type: 'LESSON_DOCUMENTATION_MISSING', count: 1 },
                ],
                urgent: 1,
                total: 1,
            },
            total_by_bucket: [],
            total_count: 1,
        });

        assert.equal(parsed.items.length, 1);
        assert.equal(parsed.items[0].eventType, 'LESSON_DOCUMENTATION_MISSING');
        assert.equal(parsed.counts.total, 1);
    });

    it('keeps bucket and type values despite camel-cased keys', () => {
        // L26-OPS-02: the counts are a list because `camelcaseKeys(deep)`
        // would rewrite dictionary keys (`OVERDUE` → `overdue`) and the filter
        // labels would read zero over a non-empty inbox.
        const parsed = rawOperationsInboxResponseSchema.parse({
            items: [],
            counts: {
                by_bucket: [{ bucket: 'OVERDUE', count: 7 }],
                by_type: [{ event_type: 'LESSON_SIGNATURE_MISSING', count: 7 }],
                urgent: 5,
                total: 7,
            },
            total_by_bucket: [],
            total_count: 0,
        });

        assert.deepEqual(parsed.counts.byBucket, [
            { bucket: 'OVERDUE', count: 7 },
        ]);
        assert.equal(
            parsed.counts.byType[0].eventType,
            'LESSON_SIGNATURE_MISSING',
        );
        assert.equal(parsed.counts.urgent, 5);
        assert.equal(parsed.totalCount, 0);
    });

    it('carries the vehicle identity through the deep camelCase transform (QA-MOBILE-019)', () => {
        const parsed = rawOperationsInboxResponseSchema.parse({
            items: [
                buildRawItem({
                    event_type: 'VEHICLE_DOCUMENT_EXPIRING',
                    subject_type: 'school_vehicle',
                    student: null,
                    vehicle: {
                        uuid: '33333333-3333-3333-3333-333333333333',
                        brand: 'Skoda',
                        model: 'Fabia',
                        registration_number: 'WA12345',
                    },
                }),
            ],
            counts: { by_bucket: [], by_type: [], urgent: 0, total: 1 },
            total_by_bucket: [],
            total_count: 1,
        });

        assert.equal(parsed.items[0].vehicle?.brand, 'Skoda');
        assert.equal(parsed.items[0].vehicle?.registrationNumber, 'WA12345');
    });

    it('parses an item with an unrecognized eventType/bucket instead of throwing', () => {
        const parsed = rawOperationsInboxResponseSchema.parse({
            items: [
                buildRawItem({
                    event_type: 'SOME_FUTURE_EVENT',
                    bucket: 'someday',
                }),
            ],
            counts: { by_bucket: [], by_type: [], urgent: 0, total: 1 },
            total_by_bucket: [],
            total_count: 1,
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

    // The fallback used to echo the event type, which is how a Polish inbox
    // ended up showing badges reading STAFF_CERTIFICATE_EXPIRING when the
    // backend gained an event the label map had not caught up with. An unknown
    // type is now named generically: still non-crashing, but never an enum.
    it('names an unknown event type generically instead of echoing it', () => {
        assert.equal(
            getOperationsInboxEventTypeLabel('UNKNOWN_EVENT'),
            'Sprawa operacyjna',
        );
    });

    it('returns destructive for urgent items and the OVERDUE bucket, secondary otherwise', () => {
        assert.equal(
            getOperationsInboxBadgeVariant({ urgent: true, bucket: 'TODAY' }),
            'destructive',
        );
        assert.equal(
            getOperationsInboxBadgeVariant({
                urgent: false,
                bucket: 'OVERDUE',
            }),
            'destructive',
        );
        assert.equal(
            getOperationsInboxBadgeVariant({ urgent: false, bucket: 'LATER' }),
            'secondary',
        );
    });
});

describe('groupOperationsInboxItemsByBucket', () => {
    const buildItem = (id: string, bucket: string): OperationsInboxItem => ({
        id,
        eventType: 'LESSON_DOCUMENTATION_MISSING',
        bucket,
        urgent: false,
        dueAt: null,
        stateSince: new Date('2026-07-10T08:00:00+02:00'),
        title: `Sprawa ${id}`,
        subjectType: 'lesson_official_entry',
        subjectUuid: id,
        student: null,
        instructor: null,
        owner: null,
        vehicle: null,
    });

    it('orders known buckets by fixed urgency regardless of input order', () => {
        const items = [
            buildItem('a', 'LATER'),
            buildItem('b', 'OVERDUE'),
            buildItem('c', 'THIS_WEEK'),
            buildItem('d', 'TODAY'),
        ];

        const groups = groupOperationsInboxItemsByBucket(items, []);

        assert.deepEqual(
            groups.map((group) => group.bucket),
            ['OVERDUE', 'TODAY', 'THIS_WEEK', 'LATER'],
        );
    });

    it('includes an unrecognized bucket in a trailing fallback group', () => {
        const items = [
            buildItem('a', 'TODAY'),
            buildItem('b', 'SOME_FUTURE_BUCKET'),
        ];

        const groups = groupOperationsInboxItemsByBucket(items, []);

        assert.equal(groups.length, 2);
        assert.equal(groups[1].bucket, 'SOME_FUTURE_BUCKET');
        assert.equal(groups[1].items.length, 1);
        assert.equal(groups[1].items[0].id, 'b');
    });

    it('heads a bucket with its backend total, not with the rows on this page', () => {
        // Two overdue cases fit on the page; the filtered inbox holds twelve.
        const items = [buildItem('a', 'OVERDUE'), buildItem('b', 'OVERDUE')];

        const [group] = groupOperationsInboxItemsByBucket(items, [
            { bucket: 'OVERDUE', count: 12 },
        ]);

        assert.equal(group.items.length, 2);
        assert.equal(group.count, 12);
    });

    it('falls back to the rows it has when the backend sent no total', () => {
        const [group] = groupOperationsInboxItemsByBucket(
            [buildItem('a', 'TODAY')],
            [],
        );

        assert.equal(group.count, 1);
    });

    it('omits groups for buckets with no matching items', () => {
        const items = [buildItem('a', 'TODAY')];

        const groups = groupOperationsInboxItemsByBucket(items, []);

        assert.equal(groups.length, 1);
        assert.equal(groups[0].bucket, 'TODAY');
    });
});
