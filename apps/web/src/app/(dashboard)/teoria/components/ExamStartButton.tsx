import type { ComponentProps } from 'react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';

import { getExamStartLabel } from '../lib/exam-start';

type ExamStartButtonProps = {
    href: string;
    canCreateExamSession: boolean;
} & Pick<
    ComponentProps<typeof Button>,
    'size' | 'className' | 'icon' | 'iconPosition'
>;

export const ExamStartButton = ({
    href,
    canCreateExamSession,
    size,
    className,
    icon,
    iconPosition,
}: ExamStartButtonProps) =>
    canCreateExamSession ? (
        <Button
            asChild
            size={size}
            className={className}
            icon={icon}
            iconPosition={iconPosition}
        >
            <Link href={href}>{getExamStartLabel(true)}</Link>
        </Button>
    ) : (
        <Button disabled size={size} className={className}>
            {getExamStartLabel(false)}
        </Button>
    );
