import { Heading } from '@/components/Heading';

export const StepHeader = ({
    title,
    description,
}: {
    title: string;
    description: string;
}) => (
    <div className="space-y-2 text-center">
        <Heading level={2} size="lg">
            {title}
        </Heading>
        <p className="text-muted-foreground">{description}</p>
    </div>
);
