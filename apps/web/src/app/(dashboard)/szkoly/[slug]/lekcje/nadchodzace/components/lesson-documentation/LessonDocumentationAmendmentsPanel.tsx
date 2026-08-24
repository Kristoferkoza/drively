'use client';

import { FilePenLine, RefreshCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import type {
    LessonEntryAmendmentCreatePayload,
    LessonEntryAmendmentListResponse,
    LessonEntryAmendmentResolutionPayload,
    LessonOfficialEntry,
} from '@/lib/lesson/documentation-schemas';
import { formatCountPl } from '@/utils/pluralizePl';

import { LessonDocumentationAmendmentForm } from './LessonDocumentationAmendmentForm';
import { LessonDocumentationAmendmentList } from './LessonDocumentationAmendmentList';
import { canRequestAmendmentForEntry } from './lesson-documentation-amendment-fields';
import { Section } from './lesson-documentation-fields';

export const LessonDocumentationAmendmentsPanel = ({
    amendments,
    officialEntry,
    canRequest,
    pending,
    submitting,
    errorMessage,
    onRefresh,
    onSubmit,
    onApprove,
    onReject,
}: {
    amendments: LessonEntryAmendmentListResponse | null;
    officialEntry: LessonOfficialEntry | null;
    canRequest: boolean;
    pending: boolean;
    submitting: boolean;
    errorMessage: string;
    onRefresh: () => void;
    onSubmit: (payload: LessonEntryAmendmentCreatePayload) => void;
    onApprove: (
        amendmentUuid: string,
        payload: LessonEntryAmendmentResolutionPayload,
    ) => void;
    onReject: (
        amendmentUuid: string,
        payload: LessonEntryAmendmentResolutionPayload,
    ) => void;
}) => {
    const items = amendments?.items ?? [];
    // `status` has no frozen-entry equivalent (QA-WEB-019): the panel opens
    // for it whenever the backend actually offers a target, even for an
    // entry nobody has signed yet, on top of the existing frozen-entry gate
    // for every other field.
    const hasStatusOption = (amendments?.statusOptions ?? []).length > 0;
    const formEnabled =
        canRequest &&
        (canRequestAmendmentForEntry(officialEntry) || hasStatusOption);

    return (
        <Section
            title="Korekty wpisu oficjalnego"
            description={[
                'Korekty służą do zgłaszania zmian po podpisaniu albo zablokowaniu wpisu.',
                'Nie nadpisują cicho danych oficjalnych.',
            ].join(' ')}
        >
            <div className="bg-card space-y-4 rounded-md border p-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2 text-sm font-bold">
                        <FilePenLine className="size-4" aria-hidden="true" />
                        {amendments
                            ? `${formatCountPl(amendments.totalCount, {
                                  one: 'korekta',
                                  few: 'korekty',
                                  many: 'korekt',
                              })} w dokumentacji`
                            : 'Korekty dokumentacji'}
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={RefreshCcw}
                        loading={pending}
                        disabled={submitting}
                        onClick={onRefresh}
                    >
                        Odśwież korekty
                    </Button>
                </div>

                {errorMessage && (
                    <p className="text-danger-text text-sm" role="alert">
                        {errorMessage}
                    </p>
                )}

                {formEnabled ? (
                    <LessonDocumentationAmendmentForm
                        amendmentsCount={amendments?.totalCount ?? null}
                        fields={amendments?.fields ?? {}}
                        statusOptions={amendments?.statusOptions ?? []}
                        pending={pending}
                        submitting={submitting}
                        onSubmit={onSubmit}
                    />
                ) : (
                    <p className="text-muted-foreground bg-muted/20 rounded-md border p-3 text-sm">
                        Korektę pola dokumentacji można zgłosić dopiero dla
                        podpisanego albo zablokowanego wpisu; korektę statusu
                        lekcji - gdy status ma dostępny cel poprawki. Zawsze
                        wymaga to odpowiedniego uprawnienia.
                    </p>
                )}

                {pending && (
                    <div className="text-muted-foreground flex items-center gap-2 text-sm">
                        <Spinner />
                        Pobieranie korekt...
                    </div>
                )}

                {/* A missing permission or a failed read is not "no
                    corrections" (L26-DS-04, QA-WEB-015): only claim the list
                    is empty once it was actually fetched without error. */}
                {!pending && !errorMessage && items.length === 0 && (
                    <p className="text-muted-foreground text-sm">
                        Brak korekt dla tego wpisu oficjalnego.
                    </p>
                )}

                <LessonDocumentationAmendmentList
                    items={items}
                    canResolve={canRequest}
                    pending={pending || submitting}
                    onApprove={onApprove}
                    onReject={onReject}
                />
            </div>
        </Section>
    );
};
