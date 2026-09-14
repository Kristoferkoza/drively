import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { PAYMENT_PRODUCT_TYPES } from '@/lib/payments/schemas/products';

import { paymentChoiceMembers } from '../helpers/payment-choices';

/*
 * The catalogue is parsed as one list, so a single product of a type this app
 * has not heard of fails the whole response and the pricing page renders its
 * error boundary. That happened: the backend gained `DRIVER_ZONE_MATERIAL` and
 * `/platnosci/cennik` went down for every reader, taking the four products
 * that were perfectly valid with it.
 *
 * Nothing on this side reads the field, so a missing value buys an outage and
 * nothing else. Keeping the two lists equal is the cheap half of that bargain.
 */
describe('payment product types', () => {
    it('lists exactly what the backend can send', () => {
        assert.deepEqual(
            [...PAYMENT_PRODUCT_TYPES].sort(),
            paymentChoiceMembers('PaymentProductType').sort(),
        );
    });
});
