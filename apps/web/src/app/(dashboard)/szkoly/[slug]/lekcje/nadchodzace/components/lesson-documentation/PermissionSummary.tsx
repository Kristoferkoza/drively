'use client';

import { ShieldCheck } from 'lucide-react';

import { type LessonDocumentation } from '@/lib/lesson/schemas/documentation';

export const PermissionSummary = ({
    documentation,
}: {
    documentation: LessonDocumentation;
}) => {
    const { permissions } = documentation;
    const actions = [
        permissions.canEditOfficialEntry ? 'Edycja wpisu oficjalnego' : null,
        permissions.canSignOfficialEntry ? 'Podpis instruktora' : null,
        permissions.canConfirmStudentSignature
            ? 'Podpis papierowy kursanta'
            : null,
        permissions.canLockOfficialEntry ? 'Blokada wpisu' : null,
        permissions.canEditTeachingNote ? 'Edycja notatki' : null,
        permissions.canExportOfficialEntry ? 'Eksport' : null,
        permissions.canCorrectOfficialEntry ? 'Korekty' : null,
    ].filter(Boolean);

    return (
        <div className="bg-muted/40 rounded-md border p-3 text-xs">
            <div className="flex items-start gap-2">
                <ShieldCheck
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                />
                <div className="space-y-1">
                    <p className="font-bold">Zakres dostępu w tym widoku</p>
                    <p className="text-muted-foreground">
                        Notatka instruktorska:{' '}
                        {permissions.canViewTeachingNote
                            ? 'widoczna dla Twojej roli'
                            : 'ukryta dla Twojej roli'}
                        . Dostępne akcje:{' '}
                        {actions.length ? actions.join(', ') : 'tylko podgląd'}.
                    </p>
                </div>
            </div>
        </div>
    );
};
