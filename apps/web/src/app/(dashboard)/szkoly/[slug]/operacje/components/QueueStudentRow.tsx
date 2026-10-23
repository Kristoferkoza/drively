import type { ReactNode } from 'react';
import Link from 'next/link';

import { PhoneCall, type LucideIcon } from 'lucide-react';

import { IconText } from '@/components/IconText';

import { toTelHref } from '@/lib/phone';

interface QueueStudentRowProps {
    href: string;
    fullName: string;
    courseLabel: string;
    detailIcon: LucideIcon;
    detail: ReactNode;
    phoneNumber?: string | null;
    badges: ReactNode;
}

export const QueueStudentRow = ({
    href,
    fullName,
    courseLabel,
    detailIcon,
    detail,
    phoneNumber,
    badges,
}: QueueStudentRowProps) => (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
            <div className="space-y-1">
                <Link
                    href={href}
                    className="hover:text-primary-text block truncate text-sm font-bold transition-colors max-sm:py-3"
                >
                    {fullName}
                </Link>
                <p className="text-muted-foreground truncate text-xs">
                    {courseLabel}
                </p>
            </div>

            <div className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 text-xs">
                <IconText
                    icon={detailIcon}
                    size="xs"
                    align="start"
                    className="min-w-0"
                >
                    <span className="min-w-0 break-words">{detail}</span>
                </IconText>

                {phoneNumber && (
                    <IconText icon={PhoneCall} size="xs" className="min-w-0">
                        {/* The pseudo-element grows the tap target to 44 px on phones. */}
                        <a
                            href={toTelHref(phoneNumber)}
                            className="hover:text-primary-text relative truncate transition-colors max-sm:after:absolute max-sm:after:-inset-x-2 max-sm:after:-inset-y-[13px] max-sm:after:content-['']"
                        >
                            {phoneNumber}
                        </a>
                    </IconText>
                )}
            </div>
        </div>

        {badges}
    </div>
);
