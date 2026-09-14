import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getCheckoutConsents,
    getConsentSegments,
} from '@/components/payments/checkout-button/checkout-helpers';

import { legalRoutes } from '@/lib/routes';

/**
 * The consent at checkout has to be readable, in every kind of purchase.
 *
 * The defect: the sentence was one string in a Label, so a learner was asked to
 * accept a regulamin they could not open from the only screen where money leaves
 * their account. Asserting the shape rather than the copy means the sentence can
 * be reworded without the link quietly falling out of it.
 */
const SOURCE_TYPES = [undefined, 'school_service'] as const;

const linkSegments = (sourceType: (typeof SOURCE_TYPES)[number]) =>
    getConsentSegments(sourceType).filter(
        (segment): segment is { label: string; href: string } =>
            typeof segment !== 'string',
    );

describe('checkout consent', () => {
    for (const sourceType of SOURCE_TYPES) {
        const name = sourceType ?? 'subscription';

        it(`names an openable regulamin for ${name}`, () => {
            const links = linkSegments(sourceType);

            assert.ok(
                links.some((link) => link.href === legalRoutes.terms.format()),
                'the terms have to be reachable from the consent',
            );
            for (const link of links) {
                assert.ok(link.label.trim(), 'every link needs a label');
                assert.ok(
                    link.href.startsWith('/'),
                    `${link.href} is not an internal document path`,
                );
            }
        });

        it(`reads as one sentence for ${name}`, () => {
            const sentence = getConsentSegments(sourceType)
                .map((segment) =>
                    typeof segment === 'string' ? segment : segment.label,
                )
                .join('');

            assert.match(sentence, /^Akceptuję /);
            assert.match(sentence, /\.$/);
            // Two spaces or a space before a comma means the segments were
            // stitched wrong, which a reader sees before any test does.
            assert.doesNotMatch(sentence, /\s{2}|\s,/);
        });
    }
});

describe('checkout consents', () => {
    it('requires the early service-start request for school service purchases', () => {
        // QA-PRAWO-002. Signing up for a school service can start delivery
        // inside the 14-day withdrawal window, exactly like a subscription,
        // so it needs the same explicit request.
        assert.ok(
            getCheckoutConsents('school_service').includes(
                'DIGITAL_CONTENT_ACCESS',
            ),
        );
    });
});
