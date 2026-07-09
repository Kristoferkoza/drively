import { CircleHelp } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Card, CardContent } from '@/components/ui/card';

export const QuestionReviewEmptyState = () => (
    <Card className="rounded-lg border-dashed shadow-none">
        <CardContent className="flex items-start gap-3 p-4 text-sm">
            <BgIcon icon={CircleHelp} color="gray" />
            <div className="space-y-1">
                <p className="font-bold">Brak pytań do podglądu</p>
                <p className="text-muted-foreground">
                    Podgląd pytań pojawi się po zakończeniu egzaminu.
                </p>
            </div>
        </CardContent>
    </Card>
);
