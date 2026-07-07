import { EmptyState } from '@/components/EmptyState';

import { publicPageMetadata } from '@/lib/seo/metadata';

import { CityCard } from './components/CityCard';
import { getPublicCities } from './lib/api';

export const revalidate = 3600;

export const metadata = publicPageMetadata({
    title: 'Szkoły jazdy w Polsce - znajdź szkołę w swoim mieście',
    description:
        'Porównaj szkoły jazdy w swoim mieście: oceny kursantów, zdawalność, ceny kursów i opinie. Wybierz szkołę i zapisz się na kurs prawa jazdy online.',
    canonical: '/szkoly-jazdy',
});

export default async function PublicCitiesPage() {
    const cities = await getPublicCities();

    return (
        <div className="space-y-8">
            <div className="max-w-2xl space-y-2">
                <h1 className="font-archivo text-3xl font-bold tracking-tight">
                    Znajdź szkołę jazdy w swoim mieście
                </h1>
                <p className="text-muted-foreground">
                    Porównaj szkoły jazdy: oceny kursantów, zdawalność, ceny i
                    opinie. Wybierz miasto, aby zobaczyć ranking szkół.
                </p>
            </div>

            {cities.length === 0 ? (
                <EmptyState
                    title="Brak szkół w bazie"
                    description="Pracujemy nad tym - wróć wkrótce."
                />
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {cities.map((city) => (
                        <CityCard key={city.citySlug} city={city} />
                    ))}
                </div>
            )}
        </div>
    );
}
