import { publicPageMetadata } from '@/lib/seo/metadata';

import { SchoolLeadForm } from './components/SchoolLeadForm';
import { normalizeLeadSource } from './lib/schemas';

export const metadata = publicPageMetadata({
    title: 'Drively dla szkół jazdy — pozyskuj kursantów bez abonamentu',
    description:
        'Bezpłatny system do prowadzenia szkoły jazdy i dostęp do kursantów szukających kursu. Bez opłaty abonamentowej. Zostaw kontakt i porozmawiajmy.',
    canonical: '/dla-szkol-jazdy',
});

const PROMISES = [
    {
        title: 'Kursanci, nie leady do odkupienia',
        body: 'Kursant znajduje Waszą szkołę w wyszukiwarce, porównuje ofertę i kupuje kurs. Płacicie prowizję od zaliczki opłaconego kursu — nie za kliknięcia i nie z góry.',
    },
    {
        title: 'System szkoły za 0 zł',
        body: 'Kalendarz jazd, kursanci, dokumentacja, płatności i rozliczenia instruktorów w jednym miejscu. Bez abonamentu, także jeśli kursanta pozyskaliście sami.',
    },
    {
        title: 'Koniec przepisywania danych',
        body: 'Oferta, zapis, płatność, kalendarz i dokumenty to jeden obieg. Nie przenosicie tych samych danych między zeszytem, arkuszem i telefonem.',
    },
];

type PageProps = {
    searchParams: Promise<{ source?: string }>;
};

const SchoolLeadPage = async ({ searchParams }: PageProps) => {
    const { source } = await searchParams;

    return (
        <div className="mx-auto max-w-5xl space-y-12">
            <header className="max-w-2xl space-y-4">
                <h1 className="font-archivo text-3xl font-bold tracking-tight sm:text-4xl">
                    Pozyskuj kursantów bez abonamentu
                </h1>
                <p className="text-muted-foreground text-lg">
                    Drively łączy marketplace kursów prawa jazdy z bezpłatnym
                    systemem do prowadzenia szkoły. Startujemy w Warszawie i
                    Toruniu — szukamy szkół, które wejdą w to z nami od
                    początku.
                </p>
            </header>

            <section
                aria-label="Co daje Drively szkole"
                className="grid gap-6 sm:grid-cols-3"
            >
                {PROMISES.map((promise) => (
                    <article
                        key={promise.title}
                        className="border-border bg-card space-y-2 rounded-xl border p-5"
                    >
                        <h2 className="font-archivo font-bold">
                            {promise.title}
                        </h2>
                        <p className="text-muted-foreground text-sm">
                            {promise.body}
                        </p>
                    </article>
                ))}
            </section>

            <section className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
                <div className="space-y-4">
                    <h2 className="font-archivo text-2xl font-bold tracking-tight">
                        Porozmawiajmy
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Zostawcie kontakt, a oddzwonimy w ciągu jednego dnia
                        roboczego. Nie zakładamy konta, nie prosimy o NIP ani o
                        cennik — chcemy najpierw posłuchać, jak działa Wasza
                        szkoła i czy Drively ma Wam co zaoferować.
                    </p>
                    <p className="text-muted-foreground text-sm">
                        Jesteście spoza Warszawy i Torunia? Zostawcie kontakt
                        mimo to — kolejne miasta wybieramy właśnie na podstawie
                        takich zgłoszeń.
                    </p>
                </div>

                <div className="border-border bg-card rounded-xl border p-6">
                    <SchoolLeadForm source={normalizeLeadSource(source)} />
                </div>
            </section>
        </div>
    );
};

export default SchoolLeadPage;
