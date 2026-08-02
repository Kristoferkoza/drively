import { publicRoutes } from '@/lib/routes';
import { absoluteUrl } from '@/lib/site-origin';

const SCHEMA_ORG_CONTEXT = 'https://schema.org';

interface BreadcrumbItem {
    name: string;
    path: string;
}

export const buildBreadcrumbJsonLd = (items: BreadcrumbItem[]) => ({
    '@context': SCHEMA_ORG_CONTEXT,
    '@type': 'BreadcrumbList' as const,
    itemListElement: items.map((item, index) => ({
        '@type': 'ListItem' as const,
        position: index + 1,
        name: item.name,
        item: absoluteUrl(item.path),
    })),
});

interface ItemListSchool {
    name: string;
    path: string;
}

export const buildCityItemListJsonLd = (
    cityName: string,
    schools: ItemListSchool[],
) => ({
    '@context': SCHEMA_ORG_CONTEXT,
    '@type': 'ItemList' as const,
    name: `Szkoły jazdy ${cityName}`,
    itemListElement: schools.map((school, index) => ({
        '@type': 'ListItem' as const,
        position: index + 1,
        name: school.name,
        url: absoluteUrl(school.path),
    })),
});

interface LocalBusinessSchool {
    name: string;
    slug: string;
    citySlug: string;
    city: string;
    address: string;
    description: string;
    imageUrl: string;
    rating: number;
    reviewCount: number;
}

export const buildSchoolLocalBusinessJsonLd = (
    school: LocalBusinessSchool,
) => ({
    '@context': SCHEMA_ORG_CONTEXT,
    '@type': 'LocalBusiness' as const,
    name: school.name,
    url: absoluteUrl(
        publicRoutes.school.format({
            citySlug: school.citySlug,
            schoolSlug: school.slug,
        }),
    ),
    description: school.description || undefined,
    image: school.imageUrl || undefined,
    // No `telephone` and no `email` (L26-MKT-05). Structured data is the loudest
    // publication there is: a number here reaches a search result page, where a
    // call button sits next to it and the platform is out of the conversation
    // before the profile is even opened.
    address: {
        '@type': 'PostalAddress' as const,
        addressLocality: school.city,
        streetAddress: school.address || undefined,
        addressCountry: 'PL',
    },
    ...(school.reviewCount > 0 && {
        aggregateRating: {
            '@type': 'AggregateRating' as const,
            ratingValue: school.rating,
            reviewCount: school.reviewCount,
        },
    }),
});

interface CourseJsonLdInput {
    offerName: string;
    category: string;
    price: number;
    schoolName: string;
    city: string;
    path: string;
}

export const buildCourseJsonLd = ({
    offerName,
    category,
    price,
    schoolName,
    city,
    path,
}: CourseJsonLdInput) => ({
    '@context': SCHEMA_ORG_CONTEXT,
    '@type': 'Course' as const,
    name: offerName,
    description: `Kurs prawa jazdy kategorii ${category} w szkole ${schoolName} (${city}).`,
    provider: {
        '@type': 'LocalBusiness' as const,
        name: schoolName,
    },
    offers: {
        '@type': 'Offer' as const,
        price,
        priceCurrency: 'PLN',
        url: absoluteUrl(path),
        availability: 'https://schema.org/InStock',
    },
});
