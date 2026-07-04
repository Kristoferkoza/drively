import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import {
    buildBreadcrumbJsonLd,
    buildCityItemListJsonLd,
    buildCourseJsonLd,
    buildSchoolLocalBusinessJsonLd,
} from '@/app/(public)/szkoly-jazdy/lib/seo';

beforeEach(() => {
    process.env.NEXT_PUBLIC_APP_ORIGIN = 'https://drivingo.pl';
});

const schoolFixture = {
    name: 'Auto Szkoła Łódzka',
    slug: 'auto-szkola-lodzka',
    citySlug: 'lodz',
    city: 'Łódź',
    address: 'ul. Piotrkowska 1, 90-001',
    phone: '+48 123 123 123',
    email: 'kontakt@example.com',
    description: 'Opis szkoły',
    imageUrl: '',
    rating: 4.8,
    reviewCount: 12,
};

describe('buildBreadcrumbJsonLd', () => {
    it('numeruje pozycje od 1 i buduje absolutne URL-e', () => {
        const jsonLd = buildBreadcrumbJsonLd([
            { name: 'Szkoły jazdy', path: '/szkoly-jazdy' },
            { name: 'Łódź', path: '/szkoly-jazdy/lodz' },
        ]);

        assert.equal(jsonLd['@type'], 'BreadcrumbList');
        assert.equal(jsonLd.itemListElement.length, 2);
        assert.equal(jsonLd.itemListElement[0].position, 1);
        assert.equal(
            jsonLd.itemListElement[1].item,
            'https://drivingo.pl/szkoly-jazdy/lodz',
        );
    });
});

describe('buildCityItemListJsonLd', () => {
    it('buduje ItemList z linkami do profili szkol', () => {
        const jsonLd = buildCityItemListJsonLd('Łódź', [
            { name: 'OSK 1', path: '/szkoly-jazdy/lodz/osk-1' },
        ]);

        assert.equal(jsonLd['@type'], 'ItemList');
        assert.equal(jsonLd.name, 'Szkoły jazdy Łódź');
        assert.equal(
            jsonLd.itemListElement[0].url,
            'https://drivingo.pl/szkoly-jazdy/lodz/osk-1',
        );
    });
});

describe('buildSchoolLocalBusinessJsonLd', () => {
    it('zawiera AggregateRating gdy sa recenzje', () => {
        const jsonLd = buildSchoolLocalBusinessJsonLd(schoolFixture);

        assert.equal(jsonLd['@type'], 'LocalBusiness');
        assert.equal(
            jsonLd.url,
            'https://drivingo.pl/szkoly-jazdy/lodz/auto-szkola-lodzka',
        );
        assert.deepEqual(jsonLd.aggregateRating, {
            '@type': 'AggregateRating',
            ratingValue: 4.8,
            reviewCount: 12,
        });
    });

    it('pomija AggregateRating bez recenzji', () => {
        const jsonLd = buildSchoolLocalBusinessJsonLd({
            ...schoolFixture,
            reviewCount: 0,
        });

        assert.equal('aggregateRating' in jsonLd, false);
    });
});

describe('buildCourseJsonLd', () => {
    it('buduje Course z Offer w PLN', () => {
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
            'https://drivingo.pl/szkoly-jazdy/lodz/auto-szkola-lodzka/kursy/abc',
        );
    });
});
