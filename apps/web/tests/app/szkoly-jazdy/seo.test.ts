import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import {
    buildBreadcrumbJsonLd,
    buildCityItemListJsonLd,
    buildCourseJsonLd,
    buildSchoolLocalBusinessJsonLd,
    buildSchoolMetaDescription,
} from '@/app/(public)/szkoly-jazdy/lib/seo';
import { BRAND_ORIGIN } from '@/lib/brand';

beforeEach(() => {
    process.env.NEXT_PUBLIC_APP_ORIGIN = BRAND_ORIGIN;
});

const schoolFixture = {
    name: 'Auto Szkoła Łódzka',
    slug: 'auto-szkola-lodzka',
    citySlug: 'lodz',
    city: 'Łódź',
    address: 'ul. Piotrkowska 1, 90-001',
    description: 'Opis szkoły',
    imageUrl: '',
    rating: 4.8,
    reviewCount: 12,
};

describe('buildBreadcrumbJsonLd', () => {
    it('numbers positions from 1 and builds absolute URLs', () => {
        const jsonLd = buildBreadcrumbJsonLd([
            { name: 'Szkoły jazdy', path: '/szkoly-jazdy' },
            { name: 'Łódź', path: '/szkoly-jazdy/lodz' },
        ]);

        assert.equal(jsonLd['@type'], 'BreadcrumbList');
        assert.equal(jsonLd.itemListElement.length, 2);
        assert.equal(jsonLd.itemListElement[0].position, 1);
        assert.equal(
            jsonLd.itemListElement[1].item,
            `${BRAND_ORIGIN}/szkoly-jazdy/lodz`,
        );
    });
});

describe('buildCityItemListJsonLd', () => {
    it('builds an ItemList with links to school profiles', () => {
        const jsonLd = buildCityItemListJsonLd('Łódź', [
            { name: 'OSK 1', path: '/szkoly-jazdy/lodz/osk-1' },
        ]);

        assert.equal(jsonLd['@type'], 'ItemList');
        assert.equal(jsonLd.name, 'Szkoły jazdy Łódź');
        assert.equal(
            jsonLd.itemListElement[0].url,
            `${BRAND_ORIGIN}/szkoly-jazdy/lodz/osk-1`,
        );
    });
});

describe('buildSchoolLocalBusinessJsonLd', () => {
    it('includes AggregateRating when there are reviews', () => {
        const jsonLd = buildSchoolLocalBusinessJsonLd(schoolFixture);

        assert.equal(jsonLd['@type'], 'LocalBusiness');
        assert.equal(
            jsonLd.url,
            `${BRAND_ORIGIN}/szkoly-jazdy/lodz/auto-szkola-lodzka`,
        );
        assert.deepEqual(jsonLd.aggregateRating, {
            '@type': 'AggregateRating',
            ratingValue: 4.8,
            reviewCount: 12,
        });
    });

    it('publishes no telephone and no e-mail address', () => {
        // L26-MKT-05. Structured data is the loudest publication there is: a
        // number here reaches the search result page, with a call button next
        // to it, before anyone opens the profile.
        // Deliberately handed the fields anyway, because the guard has to hold
        // against the caller, not against a fixture that already tidied up.
        const withContact = {
            ...schoolFixture,
            phone: '+48 123 123 123',
            email: 'kontakt@example.com',
        };
        const jsonLd = JSON.stringify(
            buildSchoolLocalBusinessJsonLd(withContact),
        );

        assert.equal(jsonLd.includes('telephone'), false);
        assert.equal(jsonLd.includes('123 123 123'), false);
        assert.equal(jsonLd.includes('kontakt@example.com'), false);
    });

    it('omits AggregateRating when there are no reviews', () => {
        const jsonLd = buildSchoolLocalBusinessJsonLd({
            ...schoolFixture,
            reviewCount: 0,
        });

        assert.equal('aggregateRating' in jsonLd, false);
    });
});

describe('buildCourseJsonLd', () => {
    it('builds a Course with an Offer in PLN', () => {
        const jsonLd = buildCourseJsonLd({
            offerName: 'Kurs kategorii B',
            category: 'B',
            price: 3900,
            schoolName: 'Auto Szkoła Łódzka',
            city: 'Łódź',
            path: '/szkoly-jazdy/lodz/auto-szkola-lodzka/kursy/abc',
        });

        assert.equal(jsonLd['@type'], 'Course');
        assert.equal(jsonLd.offers.price, 3900);
        assert.equal(jsonLd.offers.priceCurrency, 'PLN');
        assert.equal(
            jsonLd.offers.url,
            `${BRAND_ORIGIN}/szkoly-jazdy/lodz/auto-szkola-lodzka/kursy/abc`,
        );
    });
});

describe('buildSchoolMetaDescription', () => {
    // QA-SEO-004. "ocena 0.0/5 (0 opinii)" in a search result reads as the
    // worst possible score, not as "no reviews yet"; the rest of the page
    // already refuses to render a bare zero in three other places.
    it('mentions both the rating and the pass rate when both exist', () => {
        const description = buildSchoolMetaDescription({
            name: 'Auto Szkoła Łódzka',
            city: 'Łódź',
            rating: 4.8,
            reviewCount: 12,
            passRate: 87,
        });

        assert.equal(
            description,
            'Auto Szkoła Łódzka w mieście Łódź: ocena 4,8/5 (12 opinii), zdawalność 87%. Sprawdź cennik kursów i zapisz się online.',
        );
    });

    it('omits the rating clause entirely for a school with no reviews', () => {
        const description = buildSchoolMetaDescription({
            name: 'Nowa Szkoła',
            city: 'Łódź',
            rating: 0,
            reviewCount: 0,
            passRate: 87,
        });

        assert.equal(description.includes('opinii'), false);
        assert.equal(
            description,
            'Nowa Szkoła w mieście Łódź: zdawalność 87%. Sprawdź cennik kursów i zapisz się online.',
        );
    });

    it('omits the pass rate clause entirely when the backend withheld it', () => {
        const description = buildSchoolMetaDescription({
            name: 'Auto Szkoła Łódzka',
            city: 'Łódź',
            rating: 4.8,
            reviewCount: 12,
            passRate: null,
        });

        assert.equal(description.includes('zdawalność'), false);
        assert.equal(
            description,
            'Auto Szkoła Łódzka w mieście Łódź: ocena 4,8/5 (12 opinii). Sprawdź cennik kursów i zapisz się online.',
        );
    });

    it('drops the colon too when neither clause has anything to say', () => {
        const description = buildSchoolMetaDescription({
            name: 'Nowa Szkoła',
            city: 'Łódź',
            rating: 0,
            reviewCount: 0,
            passRate: null,
        });

        assert.equal(
            description,
            'Nowa Szkoła w mieście Łódź. Sprawdź cennik kursów i zapisz się online.',
        );
    });
});
