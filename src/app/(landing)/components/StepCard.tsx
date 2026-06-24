interface StepCardProps {
    stepNumber: string;
    title: string;
    description: string;
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}

export const StepCard = ({
    stepNumber,
    title,
    description,
    icon: Icon,
}: StepCardProps) => (
    <div className="px-10 py-8">
        <div
            className="mb-4 text-[4.5rem] leading-none font-bold text-gray-100 select-none"
            aria-hidden="true"
        >
            {stepNumber}
        </div>
        <div
            className="mb-4 flex size-12 items-center justify-center rounded-xl bg-blue-600/10"
            aria-hidden="true"
        >
            <Icon className="size-6 shrink-0 text-blue-600" />
        </div>
        <h3 className="mb-2 text-lg font-bold">{title}</h3>
        <p className="text-muted-foreground text-sm">{description}</p>
    </div>
);
