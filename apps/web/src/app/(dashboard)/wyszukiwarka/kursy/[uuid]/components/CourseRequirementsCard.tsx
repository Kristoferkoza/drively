import { AlertTriangle, CheckCircle2, FileText } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { LicenseEligibility } from '@/lib/category';
import { formatDate } from '@/lib/formatters/date';
import { formatCountPl } from '@/utils/pluralize-pl';

const getStatusLabel = (status: LicenseEligibility['status']): string => {
    switch (status) {
        case 'CAN_OBTAIN_LICENSE':
            return 'Możesz uzyskać prawo jazdy';
        case 'CAN_START_COURSE':
            return 'Możesz rozpocząć kurs';
        case 'CAN_START_WITH_GUARDIAN_CONSENT':
            return 'Możesz zacząć kurs za zgodą opiekuna';
        case 'NOT_ELIGIBLE':
            return 'Jeszcze nie możesz rozpocząć kursu';
        case 'MISSING_BIRTH_DATE':
            return 'Uzupełnij datę urodzenia w profilu';
        case 'REQUIRES_EXISTING_LICENSE':
            return 'Wymagana wcześniejsza kategoria';
        default:
            return status;
    }
};

export const CourseRequirementsCard = ({
    requirements,
}: {
    requirements: LicenseEligibility;
}) => {
    const canStart = requirements.canStartCourse;

    return (
        <Card
            className={canStart ? 'border-green-600/40' : 'border-yellow-700'}
        >
            <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle>Wymagania prawne</CardTitle>
                    <Badge variant={canStart ? 'success' : 'warning'}>
                        {getStatusLabel(requirements.status)}
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="space-y-4">
                <div className="grid gap-2 text-sm sm:grid-cols-2">
                    <IconText icon={CheckCircle2} iconClassName="size-4">
                        <span>
                            Minimalny wiek:{' '}
                            {formatCountPl(requirements.minAgeYears, {
                                one: 'rok',
                                few: 'lata',
                                many: 'lat',
                            })}
                        </span>
                    </IconText>

                    {requirements.eligibleFrom && (
                        <IconText icon={CheckCircle2} iconClassName="size-4">
                            <span>
                                Start kursu od:{' '}
                                {formatDate(requirements.eligibleFrom)}
                            </span>
                        </IconText>
                    )}

                    {requirements.requiresGuardianConsent && (
                        <IconText icon={AlertTriangle} iconClassName="size-4">
                            <span>Wymagana zgoda rodzica lub opiekuna</span>
                        </IconText>
                    )}

                    {requirements.requiresExistingLicenseCategory && (
                        <IconText icon={AlertTriangle} iconClassName="size-4">
                            <span>
                                Wymagana kat.{' '}
                                {requirements.requiresExistingLicenseCategory}
                            </span>
                        </IconText>
                    )}
                </div>

                <div className="space-y-2">
                    <p className="font-bold">Dokumenty i formalności</p>
                    <div className="flex flex-wrap gap-2">
                        {requirements.requiredDocuments.map((document) => (
                            <Badge key={document} showIcon={false}>
                                {document}
                            </Badge>
                        ))}
                    </div>
                </div>

                {requirements.legalNotes.length > 0 && (
                    <div className="space-y-2">
                        <p className="font-bold">Uwagi</p>
                        <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
                            {requirements.legalNotes.map((note) => (
                                <li key={note}>{note}</li>
                            ))}
                        </ul>
                    </div>
                )}

                <IconText icon={FileText} iconClassName="size-4">
                    <span className="text-muted-foreground text-sm">
                        Przed zapisem szkoła może poprosić o numer PKK i
                        aktualne orzeczenia.
                    </span>
                </IconText>
            </CardContent>
        </Card>
    );
};
