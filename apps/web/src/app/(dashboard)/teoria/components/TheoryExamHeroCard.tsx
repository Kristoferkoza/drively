import { ArrowRight, ClipboardList } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { Card } from '@/components/ui/card';

import { cn } from '@/lib/cn';

import { useAcceleratedExamPreference } from '../hooks/use-accelerated-exam-preference';
import { withAcceleratedExam } from '../lib/accelerated-exam';
import { AcceleratedExamToggle } from './AcceleratedExamToggle';
import { ExamStartButton } from './ExamStartButton';

interface TheoryExamHeroCardProps {
    href: string;
    description: string;
    canStart: boolean;
    canUseAcceleratedExam: boolean;
    acceleratedUnavailableHint: string;
    className?: string;
}

export const TheoryExamHeroCard = ({
    href,
    description,
    canStart,
    canUseAcceleratedExam,
    acceleratedUnavailableHint,
    className,
}: TheoryExamHeroCardProps) => {
    const [preferred, setPreferred] = useAcceleratedExamPreference();
    const accelerated = canUseAcceleratedExam && preferred;

    return (
        <Card
            variant="summary"
            className={cn('flex flex-col gap-5 p-5 sm:p-6', className)}
        >
            <div className="flex items-start gap-4">
                <div className="bg-primary text-primary-foreground flex size-12 shrink-0 items-center justify-center rounded-md">
                    <ClipboardList
                        className="size-6 shrink-0"
                        aria-hidden="true"
                    />
                </div>

                <div className="space-y-1">
                    <Heading level={2}>Egzamin próbny</Heading>
                    <p className="text-muted-foreground text-sm">
                        {description}
                    </p>
                </div>
            </div>

            <div className="mt-auto flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <ExamStartButton
                    href={withAcceleratedExam(href, accelerated)}
                    canCreateExamSession={canStart}
                    icon={ArrowRight}
                    iconPosition="end"
                    className="w-full sm:w-auto"
                />
                <AcceleratedExamToggle
                    checked={accelerated}
                    canUseAcceleratedExam={canUseAcceleratedExam}
                    unavailableHint={acceleratedUnavailableHint}
                    onCheckedChange={setPreferred}
                />
            </div>
        </Card>
    );
};
