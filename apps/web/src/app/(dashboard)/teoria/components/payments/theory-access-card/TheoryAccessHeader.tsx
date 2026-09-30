import { CheckCircle2, LockKeyhole } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { MOCK_EXAM_FORMS } from '@/lib/theory-exam-facts';
import { formatCountPl } from '@/utils/pluralize-pl';

interface TheoryAccessHeaderProps {
    isUnlocked: boolean;
    canBuyAccess: boolean;
    freeExamAttemptsPerDay: number;
}

export const TheoryAccessHeader = ({
    isUnlocked,
    canBuyAccess,
    freeExamAttemptsPerDay,
}: TheoryAccessHeaderProps) => {
    const Icon = isUnlocked ? CheckCircle2 : LockKeyhole;

    return (
        <CardHeader className="gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                    <CardTitle>
                        <IconText icon={Icon} iconTone="primary">
                            Dostęp do teorii
                        </IconText>
                    </CardTitle>
                    <CardDescription>
                        Darmowo możesz wykonać{' '}
                        {formatCountPl(freeExamAttemptsPerDay, MOCK_EXAM_FORMS)}{' '}
                        dziennie.{' '}
                        {canBuyAccess
                            ? 'Ćwiczenia, szybka powtórka, błędy i kolejne egzaminy odblokujesz na dedykowanej stronie cennika.'
                            : 'Ćwiczenia, szybką powtórkę, błędy i kolejne egzaminy otwiera pełny dostęp od szkoły jazdy.'}
                    </CardDescription>
                </div>

                <Badge variant={isUnlocked ? 'success' : 'secondary'}>
                    {isUnlocked ? 'Aktywna subskrypcja' : 'Plan darmowy'}
                </Badge>
            </div>
        </CardHeader>
    );
};
