import { Heading } from '@/components/Heading';

interface SubmissionModerationContentPreviewProps {
    content: string;
}

export const SubmissionModerationContentPreview = ({
    content,
}: SubmissionModerationContentPreviewProps) => (
    <div className="space-y-3">
        <Heading level={3}>Treść zgłoszenia</Heading>
        <div className="bg-muted/40 rounded-md border p-4 text-sm leading-6 whitespace-pre-line">
            {content}
        </div>
    </div>
);
