interface SubmissionModerationContentPreviewProps {
    content: string;
}

export const SubmissionModerationContentPreview = ({
    content,
}: SubmissionModerationContentPreviewProps) => (
    <div className="space-y-3">
        <h3 className="font-bold">Treść zgłoszenia</h3>
        <div className="bg-muted/40 rounded-lg border p-4 text-sm leading-6 whitespace-pre-line">
            {content}
        </div>
    </div>
);
