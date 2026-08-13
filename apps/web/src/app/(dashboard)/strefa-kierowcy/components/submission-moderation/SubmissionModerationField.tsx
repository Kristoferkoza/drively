interface SubmissionModerationFieldProps {
    label: string;
    value: string | number | null;
}

export const SubmissionModerationField = ({
    label,
    value,
}: SubmissionModerationFieldProps) => {
    if (value === null || value === '') return null;

    return (
        <div className="space-y-1 rounded-md border p-3 text-sm">
            <p className="text-muted-foreground">{label}</p>
            <p className="font-bold">{value}</p>
        </div>
    );
};
