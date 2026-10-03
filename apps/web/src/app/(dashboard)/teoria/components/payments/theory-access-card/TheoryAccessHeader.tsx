import { LockKeyhole } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { MOCK_EXAM_FORMS } from '@/lib/theory-exam-facts';
import { formatCountPl } from '@/utils/pluralize-pl';

interface TheoryAccessHeaderProps {
    canBuyAccess: boolean;
    freeExamAttemptsPerDay: number;
}

export const TheoryAccessHeader = ({
    canBuyAccess,
    freeExamAttemptsPerDay,
}: TheoryAccessHeaderProps) => {
    return (
        <CardHeader className="gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                    <CardTitle>
                        <IconText icon={LockKeyhole} iconTone="primary">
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

                <Badge variant="secondary">Plan darmowy</Badge>
            </div>
        </CardHeader>
    );
};
