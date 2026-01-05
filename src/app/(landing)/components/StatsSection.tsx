import { BookOpen, Star, Trophy, Users } from 'lucide-react';

const stats = [
    {
        icon: Users,
        value: '50 000+',
        label: 'Aktywnych użytkowników',
    },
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
        <section className="bg-card border-border border-y px-4 py-16 md:px-10 lg:px-16">
            <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
                {stats.map(({ label, value, icon: Icon }, index) => (
                    <div
                        key={label}
                        className="animate-fade-up text-center"
                        style={{ animationDelay: `${index * 100}ms` }}
                    >
                        <div className="bg-primary-light mx-auto mb-4 flex size-12 items-center justify-center rounded-xl">
                            <Icon className="text-primary size-6" />
                        </div>
                        <div className="text-foreground mb-1 text-xl font-bold md:text-2xl">
                            {value}
                        </div>
                        <div className="text-muted-foreground text-sm">
                            {label}
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
};
