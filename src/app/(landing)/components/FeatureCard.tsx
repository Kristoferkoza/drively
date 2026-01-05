interface FeatureCardProps {
    index: number;
    title: string;
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
    description: string;
}

export const FeatureCard = ({
    index,
    title,
    icon: Icon,
    description,
}: FeatureCardProps) => (
    <div
        key={title}
        className="group border-border bg-background hover:border-primary/30 hover:shadow-card-hover animate-fade-up rounded-2xl border p-6 transition-all"
        style={{ animationDelay: `${index * 100}ms` }}
    >
        <div className="bg-primary-light group-hover:bg-primary group-hover:text-primary-foreground mb-4 flex size-12 items-center justify-center rounded-xl transition-colors">
            <Icon
                className="text-primary group-hover:text-primary-foreground size-6 transition-colors"
                aria-hidden="true"
            />
        </div>

        <h3 className="text-foreground mb-2 text-lg font-bold">{title}</h3>
        <p className="text-muted-foreground text-sm">{description}</p>
    </div>
);
