import type { ComponentType } from 'react';
import Link from 'next/link';

import { Archive, ArrowRight, RotateCcw, ShieldAlert } from 'lucide-react';

import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';

import { formatDate } from '@/lib/formatters/date';
import { driverZoneRoutes } from '@/lib/routes';

import { resolveDriverZoneReports } from '../lib/actions';
import type {
    DriverZoneModerationAction,
    DriverZoneModerationPost,
    DriverZonePostKind,
} from '../lib/schemas';
import { getDriverZoneKindBadgeVariant } from '../lib/utils';

interface DriverZoneModerationQueueProps {
    posts: DriverZoneModerationPost[];
}

interface ModerationActionFormProps {
    postUuid: string;
    action: DriverZoneModerationAction;
    label: string;
    description: string;
    icon: ComponentType<{ className?: string }>;
    variant: 'default' | 'destructive';
}

const RESTORE_REPORTS_DESCRIPTION =
    'Zamknij otwarte zgłoszenia i opublikuj wpis ponownie.';
const ARCHIVE_REPORTS_DESCRIPTION =
    'Zamknij otwarte zgłoszenia i ukryj wpis jako archiwalny.';

const getStatusBadgeVariant = (status: string): BadgeVariant => {
    if (status === 'PUBLISHED') return 'success';
    if (status === 'ARCHIVED' || status === 'REJECTED') return 'destructive';
    return 'pending';
};

const getModerationPostDetailsHref = (
    kind: DriverZonePostKind,
    postUuid: string,
): string => {
    switch (kind) {
        case 'EDUCATIONAL_MATERIAL':
            return driverZoneRoutes.educationalMaterialDetails.format({
                postUuid,
            });
        case 'LEGAL_UPDATE':
            return driverZoneRoutes.legalUpdateDetails.format({ postUuid });
        case 'JOB_OFFER':
            return driverZoneRoutes.jobOfferDetails.format({ postUuid });
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
};

const ModerationActionForm = ({
    postUuid,
    action,
    label,
    description,
    icon: Icon,
    variant,
}: ModerationActionFormProps) => (
    <form
        action={resolveDriverZoneReports.bind(null, postUuid, action)}
        className="space-y-3 rounded-lg border p-4"
    >
        <div className="space-y-1">
            <p className="text-sm font-bold">{label}</p>
            <p className="text-muted-foreground text-sm">{description}</p>
        </div>
        <div className="space-y-2">
            <Label htmlFor={`${postUuid}-${action}-note`}>
                Notatka moderatora
            </Label>
            <Textarea
                id={`${postUuid}-${action}-note`}
                name="note"
                maxLength={500}
                placeholder="Dodaj krótkie uzasadnienie decyzji."
            />
        </div>
        <Button type="submit" variant={variant} size="sm">
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {label}
        </Button>
    </form>
);

export const DriverZoneModerationQueue = ({
    posts,
}: DriverZoneModerationQueueProps) => {
    if (posts.length === 0) {
        return (
            <Card>
                <CardContent className="space-y-2 p-6 text-center">
                    <ShieldAlert
                        className="text-muted-foreground mx-auto size-8"
                        aria-hidden="true"
                    />
                    <h2 className="text-lg font-bold">
                        Brak otwartych zgłoszeń
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        W kolejce nie ma wpisów wymagających ponownej
                        weryfikacji.
                    </p>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-4">
            {posts.map((post) => {
                const detailsHref = getModerationPostDetailsHref(
                    post.kind,
                    post.uuid,
                );
                const displayAuthor = post.organizationName || post.authorName;

                return (
                    <Card key={post.uuid}>
                        <CardHeader className="space-y-4">
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge
                                    variant={getDriverZoneKindBadgeVariant(
                                        post.kind,
                                    )}
                                >
                                    {post.kindLabel}
                                </Badge>
                                <Badge
                                    variant={getStatusBadgeVariant(post.status)}
                                >
                                    {post.statusLabel}
                                </Badge>
                                <Badge variant="warning">
                                    {post.reportCount} zgł.
                                </Badge>
                                {post.licenseCategory && (
                                    <Badge variant="secondary">
                                        Kat. {post.licenseCategory}
                                    </Badge>
                                )}
                                {post.city && <Badge>{post.city}</Badge>}
                            </div>

                            <div className="space-y-2">
                                <h2 className="text-xl font-bold text-balance">
                                    {post.title}
                                </h2>
                                <p className="text-muted-foreground max-w-3xl text-sm">
                                    {post.excerpt}
                                </p>
                                <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-sm">
                                    <span>Autor: {displayAuthor}</span>
                                    <span>
                                        Aktualizacja:{' '}
                                        {formatDate(post.updatedAt)}
                                    </span>
                                    {post.publishedAt && (
                                        <span>
                                            Publikacja:{' '}
                                            {formatDate(post.publishedAt)}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {post.moderationNote && (
                                <div className="bg-muted/40 rounded-lg border p-3 text-sm">
                                    <span className="font-bold">
                                        Notatka moderacji:{' '}
                                    </span>
                                    {post.moderationNote}
                                </div>
                            )}
                        </CardHeader>

                        <CardContent className="space-y-5">
                            <div className="space-y-3">
                                <div className="flex items-center justify-between gap-3">
                                    <h3 className="font-bold">
                                        Najnowsze zgłoszenia
                                    </h3>
                                    <Button asChild size="sm" variant="outline">
                                        <Link href={detailsHref}>
                                            Podejrzyj wpis
                                            <ArrowRight
                                                className="size-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                        </Link>
                                    </Button>
                                </div>

                                <div className="grid gap-3 md:grid-cols-2">
                                    {post.latestReports.map((report) => (
                                        <div
                                            key={[
                                                report.userEmail,
                                                report.updatedAt,
                                            ].join('-')}
                                            className="bg-muted/40 space-y-2 rounded-lg border p-3 text-sm"
                                        >
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Badge variant="destructive">
                                                    {report.reasonLabel}
                                                </Badge>
                                                <span className="text-muted-foreground">
                                                    {formatDate(
                                                        report.updatedAt,
                                                    )}
                                                </span>
                                            </div>
                                            <p className="text-muted-foreground">
                                                {report.userEmail}
                                            </p>
                                            {report.note && (
                                                <p>{report.note}</p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <Separator />

                            <div className="grid gap-4 lg:grid-cols-2">
                                <ModerationActionForm
                                    postUuid={post.uuid}
                                    action="RESTORE"
                                    label="Przywróć publikację"
                                    description={RESTORE_REPORTS_DESCRIPTION}
                                    icon={RotateCcw}
                                    variant="default"
                                />
                                <ModerationActionForm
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
            })}
        </div>
    );
};
