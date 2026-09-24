import Link from 'next/link';

import { Check, FileText, X } from 'lucide-react';

import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { schoolRoutes } from '@/lib/routes';

import { printableDocuments } from '../lib/course-package-archive';
import type { CompletionPackage } from '../lib/schemas/completion-package';
import { ArchiveDownloadButton } from './ArchiveDownloadButton';

// One place the office looks the moment a course ends; every document already
// exists elsewhere. A document that cannot be issued yet says why, because
// nothing here and not yet earned are different answers.
export const StudentCompletionPackageCard = ({
    packageState,
    schoolSlug,
    courseUuid,
}: {
    packageState: CompletionPackage | null;
    schoolSlug: string;
    courseUuid: string;
}) => {
    if (!packageState) return null;

    const courseHref = schoolRoutes.student.format({ schoolSlug, courseUuid });

    return (
        <DetailSectionCard
            header={
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                        <DetailSectionTitle>
                            Pakiet zakończenia kursu
                        </DetailSectionTitle>
                        <p className="text-muted-foreground text-xs">
                            {packageState.isClosed && packageState.closedAt ? (
                                <>
                                    Kurs zamknięty{' '}
                                    <DateTime
                                        date={packageState.closedAt}
                                        format="date"
                                    />
                                    .
                                </>
                            ) : (
                                'Kurs jeszcze trwa, pakiet pokazuje, co już jest gotowe.'
                            )}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge
                            variant={
                                packageState.readyCount ===
                                packageState.totalCount
                                    ? 'success'
                                    : 'secondary'
                            }
                        >
                            Gotowe: {packageState.readyCount}/
                            {packageState.totalCount}
                        </Badge>
                        {printableDocuments(packageState.documents).length >
                            0 && (
                            <ArchiveDownloadButton
                                href={`${courseHref}/komplet`}
                                label="Pobierz komplet (ZIP)"
                                pendingLabel="Przygotowujemy komplet…"
                            />
                        )}
                    </div>
                </div>
            }
        >
            <ul className="space-y-2">
                {packageState.documents.map((document) => (
                    <li
                        key={document.key}
                        className="bg-muted/50 flex flex-wrap items-center justify-between gap-2 rounded-md px-3 py-2 text-sm"
                    >
                        <div className="flex min-w-0 items-start gap-2">
                            {document.available ? (
                                <Check
                                    className="text-success-text mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            ) : (
                                <X
                                    className="text-muted-foreground mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            )}
                            <div className="min-w-0">
                                <p className="truncate">{document.title}</p>
                                {document.reason && (
                                    <p className="text-muted-foreground text-xs">
                                        {document.reason}
                                    </p>
                                )}
                            </div>
                        </div>
                        {document.available && document.route && (
                            <Button
                                asChild
                                variant="outline"
                                size="sm"
                                icon={FileText}
                            >
                                <Link
                                    // Appended rather than passed as a route
                                    // param: `format` percent-encodes each
                                    // value, and the backend sends two routes
                                    // that are two segments long
                                    // (`dokumentacja/wydruk`, `egzamin/<uuid>`),
                                    // whose slash then stopped matching any route.
                                    href={`${courseHref}/${document.route}`}
                                >
                                    Otwórz
                                </Link>
                            </Button>
                        )}
                    </li>
                ))}
            </ul>
        </DetailSectionCard>
    );
};
