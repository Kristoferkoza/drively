import Link from 'next/link';

import {
    ArrowUpRight,
    BadgeCheck,
    Banknote,
    CalendarClock,
    Globe2,
    Route,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import { formatDate } from '@/lib/formatters/date';

import type { DriverZonePost } from '../../lib/schemas';
import { DriverZoneDetailInfoItem } from './DriverZoneDetailInfoItem';
import { getDriverZoneCtaRedirectHref, getTextParagraphs } from './helpers';

interface JobOfferStructuredDetailsProps {
    post: DriverZonePost;
}

export const JobOfferStructuredDetails = ({
    post,
}: JobOfferStructuredDetailsProps) => {
    if (post.kind !== 'JOB_OFFER') return null;

    const requirements = getTextParagraphs(post.jobRequirements);
    const responsibilities = getTextParagraphs(post.jobResponsibilities);
    const jobOfferType = post.jobOfferTypeLabel || post.jobOfferType;
    const contractType = post.jobContractTypeLabel || post.jobContractType;
    const workMode = post.jobWorkModeLabel || post.jobWorkMode;
    const experienceLevel =
        post.jobExperienceLevelLabel || post.jobExperienceLevel;
    const workDetails = [
        jobOfferType,
        contractType,
        workMode,
        post.jobWorkSystem,
        experienceLevel,
    ].filter(Boolean);

    if (
        requirements.length === 0 &&
        responsibilities.length === 0 &&
        workDetails.length === 0 &&
        !post.jobSalary &&
        !post.jobBenefits &&
        !post.employerDescription &&
        !post.employerVerificationStatusLabel &&
        !post.employerWebsiteUrl &&
        !post.jobApplicationDeadline &&
        !post.isRemoteRecruitment
    ) {
        return null;
    }

    return (
        <div className="grid gap-4 md:grid-cols-2">
            {requirements.length > 0 && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4">
                    <h2 className="text-base font-bold">Wymagania</h2>
                    <div className="text-muted-foreground space-y-2 text-sm leading-6">
                        {requirements.map((paragraph) => (
                            <p key={paragraph} className="wrap-break-word">
                                {paragraph}
                            </p>
                        ))}
                    </div>
                </div>
            )}

            {responsibilities.length > 0 && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4">
                    <h2 className="text-base font-bold">Obowiązki</h2>
                    <div className="text-muted-foreground space-y-2 text-sm leading-6">
                        {responsibilities.map((paragraph) => (
                            <p key={paragraph} className="wrap-break-word">
                                {paragraph}
                            </p>
                        ))}
                    </div>
                </div>
            )}

            {(workDetails.length > 0 ||
                post.jobSalary ||
                post.jobApplicationDeadline ||
                post.isRemoteRecruitment) && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4 md:col-span-2">
                    <h2 className="text-base font-bold">Warunki pracy</h2>
                    <div className="text-muted-foreground grid gap-3 text-sm md:grid-cols-2">
                        {workDetails.length > 0 && (
                            <DriverZoneDetailInfoItem icon={Route}>
                                {workDetails.join(' · ')}
                            </DriverZoneDetailInfoItem>
                        )}

                        {post.jobSalary && (
                            <DriverZoneDetailInfoItem icon={Banknote}>
                                {post.jobSalary}
                            </DriverZoneDetailInfoItem>
                        )}

                        {post.jobApplicationDeadline && (
                            <DriverZoneDetailInfoItem icon={CalendarClock}>
                                Termin aplikowania:{' '}
                                {formatDate(post.jobApplicationDeadline)}
                            </DriverZoneDetailInfoItem>
                        )}

                        {post.isRemoteRecruitment && (
                            <DriverZoneDetailInfoItem icon={Globe2}>
                                Możliwa rekrutacja zdalna
                            </DriverZoneDetailInfoItem>
                        )}
                    </div>
                </div>
            )}

            {post.jobBenefits && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4 md:col-span-2">
                    <h2 className="text-base font-bold">Benefity i wsparcie</h2>
                    <p className="text-muted-foreground text-sm leading-6 wrap-break-word">
                        {post.jobBenefits}
                    </p>
                </div>
            )}

            {(post.employerDescription ||
                post.employerVerificationStatusLabel ||
                post.employerWebsiteUrl) && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4 md:col-span-2">
                    <h2 className="text-base font-bold">Pracodawca</h2>
                    <div className="text-muted-foreground space-y-3 text-sm leading-6">
                        {post.employerVerificationStatusLabel && (
                            <DriverZoneDetailInfoItem icon={BadgeCheck}>
                                {post.employerVerificationStatusLabel}
                            </DriverZoneDetailInfoItem>
                        )}

                        {post.employerDescription && (
                            <p className="wrap-break-word">
                                {post.employerDescription}
                            </p>
                        )}

                        {post.employerWebsiteUrl && (
                            <Button
                                asChild
                                size="sm"
                                variant="outline"
                                className="h-auto min-h-9 w-full justify-start text-left whitespace-normal sm:w-auto"
                            >
                                <Link
                                    href={getDriverZoneCtaRedirectHref(
                                        post.uuid,
                                        'employer',
                                    )}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <span className="min-w-0 wrap-break-word">
                                        Strona firmy
                                    </span>
                                    <ArrowUpRight
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>
            )}

            <div className="bg-muted/40 rounded-lg border p-4 text-sm leading-6 md:col-span-2">
                <p className="font-bold">Informacja o rekrutacji</p>
                <p className="text-muted-foreground mt-2">
                    Drivingo prezentuje ogłoszenie informacyjnie i nie jest
                    stroną umowy ani procesu rekrutacyjnego. Przed aplikowaniem
                    sprawdź dane pracodawcy, warunki współpracy i sposób
                    kontaktu.
                </p>
            </div>
        </div>
    );
};
