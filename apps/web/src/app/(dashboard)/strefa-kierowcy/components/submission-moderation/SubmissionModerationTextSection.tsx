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
        <div className="space-y-2 rounded-lg border p-4 text-sm">
            <h3 className="font-bold">{title}</h3>
            <p className="text-muted-foreground leading-6 whitespace-pre-line">
                {content}
            </p>
        </div>
    );
};
