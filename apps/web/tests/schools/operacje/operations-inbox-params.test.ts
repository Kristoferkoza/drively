import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    buildOperationsInboxParams,
    parseOperationsInboxBucketFilter,
    parseOperationsInboxUrgentFilter,
} from '@/app/(dashboard)/szkoly/[slug]/operacje/lib/operations-inbox-params';

// L26-OPS-02: a Polish URL ("termin", "priorytet") on one side of the
// boundary, the English API contract ("bucket", "urgent") on the other.
describe('buildOperationsInboxParams', () => {
    it('maps the filters onto the names the backend reads', () => {
        assert.deepEqual(
            buildOperationsInboxParams({
                bucket: 'OVERDUE',
                urgent: true,
                limit: 25,
                offset: 50,
            }),
            { bucket: 'OVERDUE', urgent: 'true', limit: 25, offset: 50 },
        );
    });

    it('omits the urgency filter when it is off', () => {
        const params = buildOperationsInboxParams({ urgent: false });

        assert.equal(params.urgent, undefined);
    });

    it('adds no parameter for an empty filter set', () => {
        assert.deepEqual(buildOperationsInboxParams({}), {
            bucket: undefined,
            urgent: undefined,
            limit: undefined,
            offset: undefined,
        });
    });
});

describe('parseOperationsInboxBucketFilter', () => {
    it('accepts known buckets regardless of case', () => {
        assert.equal(parseOperationsInboxBucketFilter('dzis'), undefined);
        assert.equal(parseOperationsInboxBucketFilter('today'), 'TODAY');
        assert.equal(parseOperationsInboxBucketFilter('OVERDUE'), 'OVERDUE');
        assert.equal(
            parseOperationsInboxBucketFilter('this_week'),
            'THIS_WEEK',
        );
    });

    it('rejects an unknown value instead of forwarding it to the API', () => {
        // The backend answers 400 for an unknown bucket, so a hand-broken
        // address would blow up the page instead of showing the full list.
        assert.equal(parseOperationsInboxBucketFilter('wczoraj'), undefined);
        assert.equal(parseOperationsInboxBucketFilter(''), undefined);
        assert.equal(parseOperationsInboxBucketFilter(null), undefined);
    });
});

describe('parseOperationsInboxUrgentFilter', () => {
    it('turns the filter on only for the URL value', () => {
        assert.equal(parseOperationsInboxUrgentFilter('pilne'), true);
        assert.equal(parseOperationsInboxUrgentFilter('wszystkie'), false);
        assert.equal(parseOperationsInboxUrgentFilter(undefined), false);
    });
});
