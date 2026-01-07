import { BookOpen, Star, Trophy, Users } from 'lucide-react';

interface StatItem {
    icon: React.ComponentType<{ className?: string }>;
    value: string;
    label: string;
}

const stats: StatItem[] = [
    { icon: Users, value: '50 000+', label: 'Aktywnych użytkowników' },
    {
        icon: Trophy,
        value: '95%',
        label: 'Zdawalność za pierwszym razem',
    },
    {
        icon: BookOpen,
        value: '3 200+',
        label: 'Pytań egzaminacyjnych',
    },
    {
        icon: Star,
        value: '4.9/5',
        label: 'Ocena w App Store',
    },
];

export const StatsSection = () => {
    return (
        <section className="border-y border-gray-200 bg-white px-10 py-20">
            <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-8 md:grid-cols-4">
                {stats.map(({ label, value, icon: Icon }) => (
                    <div
                        key={label}
                        className='text-center'
                    >
                        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-blue-600/10">
                            <Icon
                                className="size-6 shrink-0 text-blue-600"
                                aria-hidden="true"
                            />
                        </div>

                        <dd className="text-xl font-bold md:text-2xl">
                            {value}
                        </dd>
                        <dt className="text-sm text-gray-600">{label}</dt>
                    </div>
                ))}
            </dl>
        </section>
    );
};
