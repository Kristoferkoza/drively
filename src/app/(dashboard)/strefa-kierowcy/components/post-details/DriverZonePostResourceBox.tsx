import Link from 'next/link';

import { ArrowUpRight, LinkIcon, Mail, Phone } from 'lucide-react';

import { Button } from '@/components/ui/button';

import type { DriverZonePost } from '../../lib/schemas';
import { getDriverZonePostExternalActionLabel } from '../../lib/utils';
import { CompletedMaterialButton } from '../CompletedMaterialButton';
import { DriverZoneContentReportDialog } from '../DriverZoneContentReportDialog';
import { DriverZoneMaterialCheckoutButton } from '../DriverZoneMaterialCheckoutButton';
import { SavedJobOfferButton } from '../SavedJobOfferButton';
import { SavedMaterialButton } from '../SavedMaterialButton';
import { getDriverZoneCtaRedirectHref } from './helpers';

interface DriverZonePostResourceBoxProps {
    post: DriverZonePost;
}

export const DriverZonePostResourceBox = ({
    post,
}: DriverZonePostResourceBoxProps) => {
    const phoneHref = post.contactPhone.replace(/\s+/g, '');
    const hasResourceBox = Boolean(
        post.kind === 'EDUCATIONAL_MATERIAL' ||
            post.kind === 'JOB_OFFER' ||
            post.kind === 'LEGAL_UPDATE' ||
            post.sourceLabel ||
            post.sourceUrl ||
            post.externalUrl ||
            post.purchaseUrl ||
            post.contactEmail ||
            post.contactPhone,
    );

    if (!hasResourceBox) return null;

    return (
        <div className="bg-muted/40 space-y-4 rounded-lg border p-4">
            {post.sourceLabel && (
                <div className="text-muted-foreground flex items-center gap-2 text-sm">
                    <LinkIcon className="size-4 shrink-0" aria-hidden="true" />
                    <span>Źródło: {post.sourceLabel}</span>
                </div>
            )}

            {post.isDrivelyIntermediated && (
                <p className="text-muted-foreground text-sm">
                    Kontakt lub zakup możesz obsłużyć bezpośrednio przez
                    Drively.
                </p>
            )}

            <div className="grid gap-2 sm:flex sm:flex-wrap">
                {post.kind === 'EDUCATIONAL_MATERIAL' && (
                    <>
                        <SavedMaterialButton
                            postUuid={post.uuid}
                            isSaved={post.isSaved}
                            className="w-full sm:w-auto"
                        />
                        <CompletedMaterialButton
                            postUuid={post.uuid}
                            isCompleted={post.isCompleted}
                            className="w-full sm:w-auto"
                        />
                    </>
                )}

                {post.kind === 'JOB_OFFER' && (
                    <SavedJobOfferButton
                        postUuid={post.uuid}
                        isSaved={post.isSaved}
                        className="w-full sm:w-auto"
                    />
                )}

                {post.externalUrl && (
                    <Button asChild className="w-full sm:w-auto">
                        <Link
                            href={getDriverZoneCtaRedirectHref(
                                post.uuid,
                                'external',
                            )}
                            target="_blank"
                            rel="noreferrer"
                        >
                            {getDriverZonePostExternalActionLabel(post)}
                            <ArrowUpRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                )}

                {post.requiresPayment && (
                    <DriverZoneMaterialCheckoutButton
                        postUuid={post.uuid}
                        hasAccess={post.hasAccess}
                        className="w-full sm:w-auto"
                    />
                )}

                {post.purchaseUrl && !post.requiresPayment && (
                    <Button
                        asChild
                        variant="outline"
                        className="w-full sm:w-auto"
                    >
                        <Link
                            href={getDriverZoneCtaRedirectHref(
                                post.uuid,
                                'purchase',
                            )}
                            target="_blank"
                            rel="noreferrer"
                        >
                            Zobacz ofertę zakupu
                            <ArrowUpRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                )}

                {post.contactEmail && (
                    <Button
                        asChild
                        variant="outline"
                        className="w-full sm:w-auto"
                    >
                        <Link href={`mailto:${post.contactEmail}`}>
                            Napisz e-mail
                            <Mail
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                )}

                {post.contactPhone && (
                    <Button
                        asChild
                        variant="outline"
                        className="w-full sm:w-auto"
                    >
                        <Link href={`tel:${phoneHref}`}>
                            Zadzwoń
                            <Phone
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                )}

                <DriverZoneContentReportDialog
                    postUuid={post.uuid}
                    kind={post.kind}
                    isReportedByMe={post.isReportedByMe}
                    className="w-full sm:w-auto"
                />

                {post.sourceUrl && (
                    <Button
                        asChild
                        variant="outline"
                        className="w-full sm:w-auto"
                    >
                        <Link
                            href={getDriverZoneCtaRedirectHref(
                                post.uuid,
                                'source',
                            )}
                            target="_blank"
                            rel="noreferrer"
                        >
                            Zobacz źródło
                            <ArrowUpRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                )}
            </div>
        </div>
    );
};
