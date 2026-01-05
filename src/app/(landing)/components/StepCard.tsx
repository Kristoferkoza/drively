interface StepCardProps {
    step: string;
    title: string;
    description: string;
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}

export const StepCard = ({
    step,
    title,
    description,
    icon: Icon,
}: StepCardProps) => {
    return (
        <div className="bg-card border-border shadow-card hover:shadow-card-hover relative space-y-3 rounded-lg border p-8 transition-shadow">
            {/* Step Number Badge */}
            <div
                className="text-primary-foreground absolute -top-4 left-8 rounded-full bg-blue-600 px-3 py-1 text-sm font-bold"
                aria-hidden="true"
            >
                {step}
            </div>

            {/* Icon Section */}
            <div
                className="mb-6 flex size-14 items-center justify-center rounded-md bg-blue-600/10"
                aria-hidden="true"
            >
                <Icon className="size-7 shrink-0 text-blue-600" />
            </div>

            {/* Title and Description */}
            <h3 className="text-lg font-bold">{title}</h3>
            <p className="text-gray-600">{description}</p>
        </div>
    );
};
