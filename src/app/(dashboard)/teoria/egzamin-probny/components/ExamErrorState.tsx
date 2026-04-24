import { AlertTriangle } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Button } from '@/components/ui/button';

interface ExamErrorStateProps {
    error: string;
    onRetry: () => void;
}

export const ExamErrorState = ({ error, onRetry }: ExamErrorStateProps) => (
    <div
        className="bg-card border-border flex flex-col gap-4 rounded-md border p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
        role="alert"
    >
        <div className="flex items-start gap-3">
            <BgIcon icon={AlertTriangle} color="red" size="xl" />

            <div>
                <p className="font-bold text-gray-900">
                    Nie udało się przygotować egzaminu
                </p>

                <p className="text-sm text-gray-600">{error}</p>
            </div>
        </div>

        <Button onClick={onRetry} size="sm" className="sm:shrink-0">
            Spróbuj ponownie
        </Button>
    </div>
);
