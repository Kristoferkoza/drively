import { BarChart3, Calendar, Users } from 'lucide-react';

const benefits = [
    {
        icon: Users,
        title: 'Zarządzanie kursantami',
        description:
            'Pełna lista kursantów, statusy kursów, dokumentacja — w jednym panelu bez papierowej roboty.',
    },
    {
        icon: Calendar,
        title: 'Harmonogram instruktorów',
        description:
            'Planuj jazdy, zarządzaj dostępnością instruktorów i synchronizuj kalendarze szkoły.',
    },
    {
        icon: BarChart3,
        title: 'Raporty i finanse',
        description:
            'Przejrzyste zestawienia finansowe, raportowanie postępów kursantów i statystyki szkoły.',
    },
];

export const SchoolSection = () => (
    <section className="bg-[#0B1628] px-10 py-20 lg:px-16">
        <div className="mx-auto max-w-6xl">
            <div className="mb-12 text-center">
                <p className="mb-3 text-sm font-bold tracking-widest text-blue-400 uppercase">
                    Dla szkół jazdy
                </p>
                <h2 className="mb-4 text-2xl font-bold text-white md:text-3xl">
                    Zarządzaj szkołą,
                    <br className="hidden sm:block" /> nie papierkową robotą
                </h2>
                <p className="mx-auto max-w-xl text-lg text-white/60">
                    Kompletny panel administracyjny dopasowany do potrzeb
                    polskich szkół nauki jazdy.
                </p>
            </div>

            <div className="mb-12 grid gap-4 md:grid-cols-3">
                {benefits.map(({ icon: Icon, title, description }) => (
                    <div
                        key={title}
                        className="rounded-xl border border-white/8 bg-white/5 p-6 transition-colors hover:border-white/15 hover:bg-white/8"
                    >
                        <div
                            className="mb-4 flex size-11 items-center justify-center rounded-lg bg-blue-600/20"
                            aria-hidden="true"
                        >
                            <Icon className="size-5 shrink-0 text-blue-400" />
                        </div>
                        <h3 className="mb-2 font-bold text-white">{title}</h3>
                        <p className="text-sm text-white/60">{description}</p>
                    </div>
                ))}
            </div>

            <div className="text-center">
                <a
                    href="mailto:kontakt@traksa.pl"
                    className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-white/8 px-6 py-3 text-sm font-bold text-white transition-colors hover:border-white/30 hover:bg-white/12"
                >
                    Skontaktuj się z nami
                </a>
                <p className="mt-3 text-sm text-white/40">
                    Wdrożenie dostosowane do potrzeb Twojej szkoły
                </p>
            </div>
        </div>
    </section>
);
