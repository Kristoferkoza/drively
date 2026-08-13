import { EmptyState } from '@/components/EmptyState';
import { PageHero } from '@/components/marketing';

import { publicPageMetadata } from '@/lib/seo/metadata';

import { PublicSchoolsExplorer } from './components/PublicSchoolsExplorer';
import { getPublicCities } from './lib/api';

export const revalidate = 3600;

export const metadata = publicPageMetadata({
    title: 'Szkoły jazdy w Polsce - znajdź szkołę w swoim mieście',
    description:
        'Porównaj szkoły jazdy w swoim mieście: oceny kursantów, zdawalność, ceny kursów i opinie. Wybierz szkołę i zapisz się na kurs prawa jazdy online.',
    canonical: '/szkoly-jazdy',
});

const PublicCitiesPage = async () => {
    const cities = await getPublicCities();

    return (
        <div className="space-y-8">
            <PageHero
                bleedTop
                eyebrow="Katalog szkół jazdy"
                title="Znajdź szkołę jazdy"
                lede="Wybierz miasto na mapie lub przejdź do listy, aby zobaczyć szkoły jazdy dostępne w Drively."
            />

            {cities.length === 0 ? (
                <EmptyState
                    title="Brak szkół w bazie"
                    description="Pracujemy nad tym - wróć wkrótce."
                />
            ) : (
                <PublicSchoolsExplorer cities={cities} />
            )}
        </div>
    );
};

export default PublicCitiesPage;
