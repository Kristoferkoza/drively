import { cn } from '@/lib/cn';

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
    <section className="bg-gray-950 px-10 py-14 lg:px-16">
        <dl className="mx-auto grid max-w-5xl grid-cols-2 gap-y-10 md:grid-cols-4">
            {stats.map(({ value, label }, i) => (
                <div
                    key={value}
                    className={cn(
                        'text-center',
                        i < stats.length - 1 &&
                            'md:border-r md:border-white/10',
                    )}
                >
                    <dd className="text-2xl font-bold text-white md:text-3xl">
                        {value}
                    </dd>
                    <dt className="mx-auto mt-2 max-w-[140px] text-sm text-white/50">
                        {label}
                    </dt>
                </div>
            ))}
        </dl>
    </section>
);
