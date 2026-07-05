import { CheckCircle2, LockKeyhole } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface TheoryAccessHeaderProps {
    isUnlocked: boolean;
}

export const TheoryAccessHeader = async ({
    isUnlocked,
}: TheoryAccessHeaderProps) => {
    const t = await getTranslations('theory.access');
    const Icon = isUnlocked ? CheckCircle2 : LockKeyhole;

    return (
        <CardHeader className="gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                    <CardTitle>
                        <IconText icon={Icon} iconTone="primary">
                            {t('headerTitle')}
                        </IconText>
                    </CardTitle>
                    <CardDescription>{t('headerDescription')}</CardDescription>
                </div>

                <Badge variant={isUnlocked ? 'success' : 'secondary'}>
                    {isUnlocked ? t('activeBadge') : t('freeBadge')}
                </Badge>
            </div>
        </CardHeader>
    );
};
