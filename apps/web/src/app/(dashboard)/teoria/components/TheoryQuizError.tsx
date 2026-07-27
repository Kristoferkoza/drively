'use client';

interface TheoryQuizErrorProps {
    message: string;
}

export const TheoryQuizError = ({ message }: TheoryQuizErrorProps) => (
    <div className="border-destructive/40 bg-destructive/5 text-danger-text rounded-lg border p-3 text-sm">
        {message}
    </div>
);
