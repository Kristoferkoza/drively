import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { Breadcrumbs } from '@/components/Breadcrumbs';
import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';
import { JsonLd } from '@/components/JsonLd';
import { PUBLIC_SEARCH_CAPABILITIES } from '@/components/school-search/capabilities';
import { schoolCountLabel } from '@/components/school-search/labels';
import { SchoolCard } from '@/components/school-search/results/SchoolCard';

import { FunnelImpressions } from '@/lib/funnel/FunnelImpressions';
import { publicRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';
import { formatCountPl } from '@/utils/pluralize-pl';

import { findCityBySlug, getCitySchools } from '../lib/api';
import { buildBreadcrumbJsonLd, buildCityItemListJsonLd } from '../lib/seo';

export const revalidate = 3600;

interface CityPageProps {
    params: Promise<{ citySlug: string }>;
}

export async function generateMetadata({
    params,
}: CityPageProps): Promise<Metadata> {
    const { citySlug } = await params;
    const city = await findCityBySlug(citySlug);
    if (!city) return {};

    return publicPageMetadata({
        title: `Szkoły jazdy ${city.city} - ranking ${formatCountPl(
            city.schoolCount,
            {
                one: 'szkoły',
                few: 'szkół',
                many: 'szkół',
            },
        )}, ceny i opinie`,
        description: `Porównaj szkoły jazdy w mieście ${city.city}: oceny kursantów, zdawalność egzaminów, ceny kursów kat. B i opinie. Zapisz się na kurs prawa jazdy online.`,
        canonical: publicRoutes.city.format({ citySlug }),
    });
}

const CityPage = async ({ params }: CityPageProps) => {
    const { citySlug } = await params;
    const city = await findCityBySlug(citySlug);
    if (!city) notFound();

    const schools = await getCitySchools(city);
    const cityPath = publicRoutes.city.format({ citySlug });
    const breadcrumbItems = [
        { name: 'Szkoły jazdy', path: publicRoutes.schoolsIndex.format() },
        { name: city.city, path: cityPath },
    ];

    return (
        <div className="space-y-8">
            {/*
             * The city page is where a stranger first sees a list of schools,
             * and until now nothing counted it: every funnel step lived behind
             * the login redirect, so a school could learn how many signed-in
             * users saw it and nothing at all about the rest.
             */}
            <FunnelImpressions
                event="SCHOOL_LISTED"
                stepKey={citySlug}
                schoolUuids={schools.map((school) => school.uuid)}
            />

            <Breadcrumbs items={breadcrumbItems} />
            <JsonLd data={buildBreadcrumbJsonLd(breadcrumbItems)} />
            <JsonLd
                data={buildCityItemListJsonLd(
                    city.city,
                    schools.map((school) => ({
                        name: school.name,
                        path: publicRoutes.school.format({
                            citySlug: school.citySlug,
                            schoolSlug: school.slug,
                        }),
                    })),
                )}
            />

            <div className="max-w-2xl space-y-2">
                <Heading level={1}>
                    Szkoły jazdy {city.city} - ranking, ceny i opinie
                </Heading>
                <p className="text-muted-foreground">
                    {schoolCountLabel(city.schoolCount)} w mieście {city.city}.
                    Porównaj oceny, zdawalność i ceny kursów, a potem zapisz się
                    online.
                </p>
            </div>

            {schools.length === 0 ? (
                <EmptyState
                    title="Brak szkół do wyświetlenia"
                    description="Żadna szkoła w tym mieście nie przyjmuje teraz zapisów. Szkoła pojawi się tutaj, gdy otworzy zapisy. Do tego czasu sprawdź pobliskie miasto."
                    action={
                        <EmptyStateAction
                            href={publicRoutes.schoolsIndex.format()}
                        >
                            Wybierz inne miasto
                        </EmptyStateAction>
                    }
                />
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {schools.map((school) => (
                        <SchoolCard
                            key={school.uuid}
                            school={school}
                            capabilities={PUBLIC_SEARCH_CAPABILITIES}
                            selectedCategory={null}
                            selectedCourseMode={null}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default CityPage;
