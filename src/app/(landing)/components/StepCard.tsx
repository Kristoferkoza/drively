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
}: StepCardProps) => (
    <div className="border-border bg-card hover:shadow-card relative space-y-3 rounded-xl border p-8 shadow-sm transition-all hover:border-blue-600/40">
        <div
            className="absolute -top-4 left-8 rounded-full bg-blue-600 px-3 py-1 text-sm font-bold text-white"
            aria-hidden="true"
        >
            {step}
        </div>

        <div
            className="mb-6 flex size-14 items-center justify-center rounded-xl bg-blue-600/10"
            aria-hidden="true"
        >
            <Icon className="size-7 shrink-0 text-blue-600" />
        </div>

        <h3 className="text-lg font-bold">{title}</h3>
        <p className="text-muted-foreground">{description}</p>
    </div>
);
