export const StepHeader = ({
    title,
    description,
}: {
    title: string;
    description: string;
}) => (
    <div className="space-y-2 text-center">
        <h2 className="text-foreground text-3xl font-bold">{title}</h2>
        <p className="text-muted-foreground">{description}</p>
    </div>
);
