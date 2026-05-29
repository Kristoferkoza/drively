interface FeatureCardProps {
    title: string;
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
    description: string;
}

export const FeatureCard = ({
    title,
    icon: Icon,
    description,
}: FeatureCardProps) => (
    <div
        className="group border-border bg-background hover:shadow-card-hover rounded-2xl border p-6 transition-all hover:border-blue-600/30"
        aria-labelledby={`feature-${title}`}
    >
        {/* Icon Section */}
        <div
            className="mb-4 flex size-12 items-center justify-center rounded-xl bg-blue-100 transition-colors group-hover:bg-blue-600 group-hover:text-white"
            aria-hidden="true"
        >
            <Icon className="size-6 text-blue-600 transition-colors group-hover:text-white shrink-0" />
        </div>

        {/* Title and Description */}
        <h3 id={`feature-${title}`} className="mb-2 text-lg font-bold">
            {title}
        </h3>
        <p className="text-sm text-gray-600">{description}</p>
    </div>
);
