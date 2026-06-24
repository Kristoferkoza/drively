interface StatItem {
    value: string;
    label: string;
}

const stats: StatItem[] = [
    { value: '3 200+', label: 'oficjalnych pytań egzaminacyjnych kat. B' },
    { value: '32', label: 'pytania na egzaminie teorii WORD' },
    { value: '25 min', label: 'czas trwania egzaminu teorii' },
    { value: '0 zł', label: 'za dostęp do teorii i symulacji egzaminu' },
];

export const StatsSection = () => (
    <section className="border-border bg-surface border-y px-10 py-16">
        <dl className="mx-auto grid max-w-5xl grid-cols-2 gap-8 md:grid-cols-4">
            {stats.map(({ value, label }) => (
                <div key={value} className="text-center">
                    <dd className="text-2xl font-bold text-blue-600 md:text-3xl">
                        {value}
                    </dd>
                    <dt className="text-muted-foreground mt-1 text-sm">
                        {label}
                    </dt>
                </div>
            ))}
        </dl>
    </section>
);
