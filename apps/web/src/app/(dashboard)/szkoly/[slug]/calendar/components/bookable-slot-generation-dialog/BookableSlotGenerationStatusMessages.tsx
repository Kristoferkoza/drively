'use client';

import { AlertTriangle, CheckCircle2 } from 'lucide-react';

import type {
    BookableSlotDraftGapWarning,
    BookableSlotDraftValidationResult,
} from '../../lib/bookable-slot-generation';
import type { BookableSlotCommitErrorNotice } from './bookable-slot-generation-dialog-utils';

interface BookableSlotGenerationStatusMessagesProps {
    commitErrorNotice: BookableSlotCommitErrorNotice | null;
    draftValidation: BookableSlotDraftValidationResult;
    draftGapWarnings: BookableSlotDraftGapWarning[];
    draftCount: number;
}

export const BookableSlotGenerationStatusMessages = ({
    commitErrorNotice,
    draftValidation,
    draftGapWarnings,
    draftCount,
}: BookableSlotGenerationStatusMessagesProps) => {
    if (commitErrorNotice) {
        return (
            <div
                className="border-destructive/30 bg-destructive/5 text-danger-text rounded-lg border px-4 py-3 text-sm"
                aria-live="polite"
            >
                <div className="flex items-start gap-2">
                    <AlertTriangle
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                    />
                    <div className="grid gap-1">
                        <p className="font-bold">
                            Nie udało się zapisać terminów
                        </p>
                        <p>{commitErrorNotice.message}</p>
                        {commitErrorNotice.description && (
                            <p>{commitErrorNotice.description}</p>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // An empty preview is an answer, told above the days by the review itself.
    if (draftCount === 0) return null;

    if (!draftValidation.isValid) {
        return (
            <div
                className="border-destructive/30 bg-destructive/5 text-danger-text rounded-lg border px-4 py-3 text-sm"
                aria-live="polite"
            >
                <div className="flex items-start gap-2">
                    <AlertTriangle
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                    />
                    <div className="grid gap-2">
                        <p className="font-bold">
                            Popraw propozycje przed zapisem
                        </p>
                        <ul className="grid list-disc gap-1 pl-4">
                            {draftValidation.issues.map((issue) => (
                                <li
                                    key={`${issue.slotId ?? 'global'}-${issue.message}`}
                                >
                                    {issue.message}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        );
    }

    if (draftGapWarnings.length > 0) {
        return (
            <div
                className="text-warning-text rounded-lg border border-yellow-500/30 bg-yellow-500/12 px-4 py-3 text-sm"
                aria-live="polite"
            >
                <div className="flex items-start gap-2">
                    <AlertTriangle
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                    />
                    <div className="grid gap-2">
                        <p className="font-bold">
                            Terminy są poprawne, ale mają luki w dostępności
                        </p>
                        <p>
                            Sprawdź, czy te luki w zadeklarowanej dostępności
                            instruktora są zamierzone. Jeśli nie, dopasuj
                            godziny albo długości jazd przed zapisem.
                        </p>
                        <ul className="grid list-disc gap-1 pl-4">
                            {draftGapWarnings.map((warning) => (
                                <li
                                    key={`${warning.date}-${warning.startTime}-${warning.endTime}`}
                                >
                                    {warning.message}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        );
    }

    if (draftCount > 0) {
        return (
            <div
                className="text-success-text rounded-lg border border-green-600/25 bg-green-600/10 px-4 py-3 text-sm"
                aria-live="polite"
            >
                <div className="flex items-start gap-2">
                    <CheckCircle2
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                    />
                    <div className="grid gap-1">
                        <p className="font-bold">
                            Propozycje są gotowe do zapisu
                        </p>
                        <p>
                            Terminy są ułożone chronologicznie, nie nachodzą na
                            siebie i nie mają luk w widocznej dostępności
                            instruktora.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return null;
};
