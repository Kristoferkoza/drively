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
            <div className="bg-primary text-primary-foreground absolute -top-4 left-8 rounded-full px-3 py-1 text-sm font-bold">
                {step}
            </div>

            <div className="bg-primary/10 mb-6 flex size-14 items-center justify-center rounded-md">
                <Icon
                    className="text-primary size-7 shrink-0"
                    aria-hidden="true"
                />
            </div>

            <h3 className="text-foreground text-lg font-bold">{title}</h3>
            <p className="text-muted-foreground">{description}</p>
        </div>
    );
};
