import Link from 'next/link';

import { Archive, ArrowRight, RotateCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

import { formatDate } from '@/lib/formatters/date';

import type { DriverZoneModerationPost } from '../../lib/schemas';
import { ReportModerationActionForm } from './ReportModerationActionForm';
import { ReportModerationPostBadges } from './ReportModerationPostBadges';
import { ReportModerationReportsList } from './ReportModerationReportsList';
import { getReportModerationDetailsHref } from './reportModerationHelpers';

interface ReportModerationPostCardProps {
    post: DriverZoneModerationPost;
}

const RESTORE_REPORTS_DESCRIPTION =
    'Zamknij otwarte zgłoszenia i opublikuj wpis ponownie.';
const ARCHIVE_REPORTS_DESCRIPTION =
    'Zamknij otwarte zgłoszenia i ukryj wpis jako archiwalny.';

export const ReportModerationPostCard = ({
    post,
}: ReportModerationPostCardProps) => {
    const detailsHref = getReportModerationDetailsHref(post.kind, post.uuid);
    const displayAuthor = post.organizationName || post.authorName;

    return (
        <Card>
            <CardHeader className="space-y-4">
                <ReportModerationPostBadges post={post} />

                <div className="space-y-2">
                    <h2 className="text-xl font-bold text-balance">
                        {post.title}
                    </h2>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        {post.excerpt}
                    </p>
                    <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-sm">
                        <span>Autor: {displayAuthor}</span>
                        <span>Aktualizacja: {formatDate(post.updatedAt)}</span>
                        {post.publishedAt && (
                            <span>
                                Publikacja: {formatDate(post.publishedAt)}
                            </span>
                        )}
                    </div>
                </div>

                {post.moderationNote && (
                    <div className="bg-muted/40 rounded-lg border p-3 text-sm">
                        <span className="font-bold">Notatka moderacji: </span>
                        {post.moderationNote}
                    </div>
                )}
            </CardHeader>

            <CardContent className="space-y-5">
                <div className="space-y-3">
                    <div
                        className={
                            'flex flex-col gap-3 sm:flex-row ' +
                            'sm:items-center sm:justify-between'
                        }
                    >
                        <h3 className="font-bold">Najnowsze zgłoszenia</h3>
                        <Button
                            asChild
                            size="sm"
                            variant="outline"
                            className="w-full sm:w-auto"
                        >
                            <Link href={detailsHref}>
                                Podejrzyj wpis
                                <ArrowRight
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            </Link>
                        </Button>
                    </div>

                    <ReportModerationReportsList reports={post.latestReports} />
                </div>

                <Separator />

                <div className="grid gap-4 lg:grid-cols-2">
                    <ReportModerationActionForm
                        postUuid={post.uuid}
                        action="RESTORE"
                        label="Przywróć publikację"
                        description={RESTORE_REPORTS_DESCRIPTION}
                        icon={RotateCcw}
                        variant="default"
                    />
                    <ReportModerationActionForm
                        postUuid={post.uuid}
                        action="ARCHIVE"
                        label="Zarchiwizuj wpis"
                        description={ARCHIVE_REPORTS_DESCRIPTION}
                        icon={Archive}
                        variant="destructive"
                    />
                </div>
            </CardContent>
        </Card>
    );
};
