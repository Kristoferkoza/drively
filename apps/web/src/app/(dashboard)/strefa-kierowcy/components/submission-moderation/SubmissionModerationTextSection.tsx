import { Heading } from '@/components/Heading';

interface SubmissionModerationTextSectionProps {
    title: string;
    content: string | null;
}

export const SubmissionModerationTextSection = ({
    title,
    content,
}: SubmissionModerationTextSectionProps) => {
    if (!content) return null;

    return (
        <div className="space-y-2 rounded-md border p-4 text-sm">
            <Heading level={3}>{title}</Heading>
            <p className="text-muted-foreground leading-6 whitespace-pre-line">
                {content}
            </p>
        </div>
    );
};
