import { Banknote, Briefcase, CalendarClock, Route } from 'lucide-react';

import { formatDate } from '@/lib/formatters/date';

import type { DriverZonePost } from '../../lib/schemas';
import { DriverZonePostCardMetaItem } from './DriverZonePostCardMetaItem';

interface DriverZonePostCardJobMetaProps {
    post: DriverZonePost;
}

export const DriverZonePostCardJobMeta = ({
    post,
}: DriverZonePostCardJobMetaProps) => {
    if (post.kind !== 'JOB_OFFER') return null;

    const jobOfferType = post.jobOfferTypeLabel || post.jobOfferType;
    const contractType = post.jobContractTypeLabel || post.jobContractType;
    const workMode = post.jobWorkModeLabel || post.jobWorkMode;
    const experienceLevel =
        post.jobExperienceLevelLabel || post.jobExperienceLevel;
    const workSummary = [workMode, post.jobWorkSystem, experienceLevel]
        .filter(Boolean)
        .join(' · ');

    return (
        <>
            {jobOfferType && (
                <DriverZonePostCardMetaItem icon={Briefcase}>
                    {jobOfferType}
                </DriverZonePostCardMetaItem>
            )}

            {contractType && (
                <DriverZonePostCardMetaItem icon={Briefcase}>
                    {contractType}
                </DriverZonePostCardMetaItem>
            )}

            {post.jobSalary && (
                <DriverZonePostCardMetaItem icon={Banknote}>
                    {post.jobSalary}
                </DriverZonePostCardMetaItem>
            )}

            {workSummary && (
                <DriverZonePostCardMetaItem icon={Route}>
                    {workSummary}
                </DriverZonePostCardMetaItem>
            )}

            {post.jobApplicationDeadline && (
                <DriverZonePostCardMetaItem icon={CalendarClock}>
                    Aplikuj do {formatDate(post.jobApplicationDeadline)}
                </DriverZonePostCardMetaItem>
            )}

            {post.expiresAt && (
                <DriverZonePostCardMetaItem icon={CalendarClock}>
                    Ważna do {formatDate(post.expiresAt)}
                </DriverZonePostCardMetaItem>
            )}
        </>
    );
};
