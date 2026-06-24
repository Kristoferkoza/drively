interface FeatureCardProps {
    title: string;
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
    description: string;
    large?: boolean;
}

export const FeatureCard = ({
    title,
    icon: Icon,
    description,
    large = false,
}: FeatureCardProps) => {
    if (large) {
        return (
            <div
                className="group border-border bg-card hover:shadow-card rounded-xl border p-8 transition-all hover:border-blue-600/30"
                aria-labelledby={`feature-${title}`}
            >
                <div
                    className="mb-5 flex size-14 items-center justify-center rounded-xl bg-blue-600/10 transition-colors group-hover:bg-blue-600"
                    aria-hidden="true"
                >
                    <Icon className="size-7 shrink-0 text-blue-600 transition-colors group-hover:text-white" />
                </div>
                <h3 id={`feature-${title}`} className="mb-3 text-xl font-bold">
                    {title}
                </h3>
                <p className="text-muted-foreground">{description}</p>
            </div>
        );
    }

    return (
        <div
            className="group border-border bg-card hover:shadow-card rounded-xl border p-6 transition-all hover:border-blue-600/30"
            aria-labelledby={`feature-${title}`}
        >
            <div
                className="mb-4 flex size-11 items-center justify-center rounded-lg bg-blue-600/10 transition-colors group-hover:bg-blue-600"
                aria-hidden="true"
            >
                <Icon className="size-5 shrink-0 text-blue-600 transition-colors group-hover:text-white" />
            </div>
            <h3 id={`feature-${title}`} className="mb-2 text-base font-bold">
                {title}
            </h3>
            <p className="text-muted-foreground text-sm">{description}</p>
        </div>
    );
};
