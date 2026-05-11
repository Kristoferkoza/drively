import { AlertTriangle } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface ExamErrorStateProps {
    error: string;
    onRetry: () => void;
}

export const ExamErrorState = ({ error, onRetry }: ExamErrorStateProps) => (
    <Card className="rounded-lg shadow-sm" role="alert">
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-start gap-3">
                <BgIcon icon={AlertTriangle} color="red" size="xl" />

                <div>
                    <strong>Nie udało się przygotować egzaminu</strong>
                    <p className="text-muted-foreground text-sm">{error}</p>
                </div>
            </div>

            <Button onClick={onRetry} size="sm" className="sm:shrink-0">
                Spróbuj ponownie
            </Button>
        </CardContent>
    </Card>
);
