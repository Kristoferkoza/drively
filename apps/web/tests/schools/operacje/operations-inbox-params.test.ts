import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    buildOperationsInboxParams,
    parseOperationsInboxBucketFilter,
    parseOperationsInboxUrgentFilter,
} from '@/app/(dashboard)/szkoly/[slug]/operacje/lib/operationsInboxParams';

// L26-OPS-02: polski URL („termin", „priorytet") po jednej stronie granicy,
// angielski kontrakt API („bucket", „urgent") po drugiej.
describe('buildOperationsInboxParams', () => {
    it('przekłada filtry na nazwy, które czyta backend', () => {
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

    it('nie wysyła filtra pilności, gdy jest wyłączony', () => {
        const params = buildOperationsInboxParams({ urgent: false });

        assert.equal(params.urgent, undefined);
    });

    it('pusty zestaw filtrów nie dokłada żadnego parametru', () => {
        assert.deepEqual(buildOperationsInboxParams({}), {
            bucket: undefined,
            urgent: undefined,
            limit: undefined,
            offset: undefined,
        });
    });
});

describe('parseOperationsInboxBucketFilter', () => {
    it('przyjmuje znane kubełki bez względu na wielkość liter', () => {
        assert.equal(parseOperationsInboxBucketFilter('dzis'), undefined);
        assert.equal(parseOperationsInboxBucketFilter('today'), 'TODAY');
        assert.equal(parseOperationsInboxBucketFilter('OVERDUE'), 'OVERDUE');
        assert.equal(
            parseOperationsInboxBucketFilter('this_week'),
            'THIS_WEEK',
        );
    });

    it('nieznaną wartość odrzuca zamiast puszczać ją do API', () => {
        // Backend odpowiada 400 na nieznany kubełek, więc ręcznie zepsuty adres
        // wywaliłby stronę zamiast pokazać pełną listę.
        assert.equal(parseOperationsInboxBucketFilter('wczoraj'), undefined);
        assert.equal(parseOperationsInboxBucketFilter(''), undefined);
        assert.equal(parseOperationsInboxBucketFilter(null), undefined);
    });
});

describe('parseOperationsInboxUrgentFilter', () => {
    it('włącza filtr tylko dla wartości z URL-a', () => {
        assert.equal(parseOperationsInboxUrgentFilter('pilne'), true);
        assert.equal(parseOperationsInboxUrgentFilter('wszystkie'), false);
        assert.equal(parseOperationsInboxUrgentFilter(undefined), false);
    });
});
