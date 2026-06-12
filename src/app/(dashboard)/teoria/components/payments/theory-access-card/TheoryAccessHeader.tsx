import { CheckCircle2, LockKeyhole } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface TheoryAccessHeaderProps {
    isUnlocked: boolean;
}

export const TheoryAccessHeader = ({ isUnlocked }: TheoryAccessHeaderProps) => (
    <CardHeader className="gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
                <CardTitle className="flex items-center gap-2">
                    {isUnlocked ? (
                        <CheckCircle2
                            className="text-primary size-5 shrink-0"
                            aria-hidden="true"
                        />
                    ) : (
                        <LockKeyhole
                            className="text-primary size-5 shrink-0"
                            aria-hidden="true"
                        />
                    )}
                    Dostęp do teorii
                </CardTitle>
                <CardDescription>
                    Darmowo możesz wykonać 1 egzamin próbny dziennie. Ćwiczenia,
                    szybka powtórka, błędy i kolejne egzaminy odblokowuje
                    subskrypcja.
                </CardDescription>
            </div>

            <Badge variant={isUnlocked ? 'success' : 'secondary'}>
                {isUnlocked ? 'Aktywna subskrypcja' : 'Plan darmowy'}
            </Badge>
        </div>
    </CardHeader>
);
