import { BookOpen, Star, Trophy, Users } from 'lucide-react';

interface StatItem {
    icon: React.ComponentType<{ className?: string }>;
    value: string;
    label: string;
    delayClass?: string;
}

const stats: StatItem[] = [
    { icon: Users, value: '50 000+', label: 'Aktywnych użytkowników' },
    {
        icon: Trophy,
        value: '95%',
        label: 'Zdawalność za pierwszym razem',
        delayClass: 'animation-delay-100',
    },
    {
        icon: BookOpen,
        value: '3 200+',
        label: 'Pytań egzaminacyjnych',
        delayClass: 'animation-delay-200',
    },
    {
        icon: Star,
        value: '4.9/5',
        label: 'Ocena w App Store',
        delayClass: 'animation-delay-300',
    },
];

export const StatsSection = () => {
    return (
        <section className="border-y border-gray-200 bg-white px-4 py-16 md:px-10 lg:px-16">
            <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-8 md:grid-cols-4">
                {stats.map(({ label, value, icon: Icon, delayClass }) => (
                    <div
                        key={label}
                        className={`animate-fade-up text-center ${delayClass ?? ''}`}
                    >
                        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-blue-600/10">
                            <Icon
                                className="size-6 shrink-0 text-blue-600"
                                aria-hidden="true"
                            />
                        </div>

                        <dd className="mb-1 text-xl font-bold md:text-2xl">
                            {value}
                        </dd>
                        <dt className="text-sm text-gray-600">{label}</dt>
                    </div>
                ))}
            </dl>
        </section>
    );
};
