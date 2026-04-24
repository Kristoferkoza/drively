import React from 'react';

import { Button } from '@/components/ui/button';

interface ExamErrorStateProps {
    error: string;
    onRetry: () => void;
}

export const ExamErrorState = ({
    error,
    onRetry,
}: ExamErrorStateProps) => {
    return (
        <div className="bg-card border-border space-y-4 rounded-xl border p-6">
            <p className="text-destructive font-medium">{error}</p>

            <Button onClick={onRetry}>Spróbuj ponownie</Button>
        </div>
    );
};
