import type { ComponentProps } from 'react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';

import {
    getExamResumeLabel,
    getExamStartLabel,
    withResumedExamSession,
} from '../lib/exam-start';
import type { InProgressExam } from '../lib/theory-summary';

type ExamStartButtonProps = {
    href: string;
    canCreateExamSession: boolean;
    /** An attempt still running comes back before the start rule, which stays as it is. */
    inProgressExam?: InProgressExam | null;
} & Pick<
    ComponentProps<typeof Button>,
    'size' | 'className' | 'icon' | 'iconPosition'
>;

export const ExamStartButton = ({
    href,
    canCreateExamSession,
    inProgressExam,
    size,
    className,
    icon,
    iconPosition,
}: ExamStartButtonProps) => {
    if (!inProgressExam && !canCreateExamSession) {
        return (
            <Button disabled size={size} className={className}>
                {getExamStartLabel(false)}
            </Button>
        );
    }

    return (
        <Button
            asChild
            size={size}
            className={className}
            icon={icon}
            iconPosition={iconPosition}
        >
            {inProgressExam ? (
                <Link
                    href={withResumedExamSession(
                        href,
                        inProgressExam.sessionId,
                    )}
                >
                    {getExamResumeLabel(inProgressExam)}
                </Link>
            ) : (
                <Link href={href}>{getExamStartLabel(true)}</Link>
            )}
        </Button>
    );
};
