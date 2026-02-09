export const StepHeader = ({
    title,
    description,
}: {
    title: string;
    description: string;
}) => (
    <div className="space-y-2 text-center">
        <h1 className="text-foreground text-2xl font-bold">{title}</h1>
        <p className="text-muted-foreground">{description}</p>
    </div>
);
