import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { PAYMENT_PRODUCT_TYPES } from '@/lib/payments/schemas/products';

import { paymentChoiceMembers } from '../helpers/payment-choices';

/*
 * The catalogue parses as one list, so one unknown product type takes the whole pricing
 * page down; nothing here reads the field, so the two lists are kept equal.
 */
describe('payment product types', () => {
    it('lists exactly what the backend can send', () => {
        assert.deepEqual(
            [...PAYMENT_PRODUCT_TYPES].sort(),
            paymentChoiceMembers('PaymentProductType').sort(),
        );
    });
});
