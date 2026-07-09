import { EmptyState } from '@/components/EmptyState';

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
            <div className="max-w-2xl space-y-2">
                <h1 className="font-archivo text-3xl font-bold tracking-tight">
                    Znajdź szkołę jazdy
                </h1>
                <p className="text-muted-foreground">
                    Wybierz miasto na mapie lub przejdź do listy, aby zobaczyć
                    szkoły jazdy dostępne w Drivingo.
                </p>
            </div>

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
