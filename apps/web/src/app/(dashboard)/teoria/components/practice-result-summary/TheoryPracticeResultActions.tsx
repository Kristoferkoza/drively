import Link from 'next/link';

import { RotateCcw, Target } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface TheoryPracticeResultActionsProps {
    backHref: string;
    fixMistakesHref?: string;
    backLabel: string;
    restartLabel: string;
    onRestart: () => void;
}

export const TheoryPracticeResultActions = ({
    backHref,
    fixMistakesHref,
    backLabel,
    restartLabel,
    onRestart,
}: TheoryPracticeResultActionsProps) => (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
            variant="outline"
            icon={RotateCcw}
            iconPosition="end"
            onClick={onRestart}
            className="w-full sm:w-auto"
        >
            {restartLabel}
        </Button>
        <Button
            asChild
            variant={fixMistakesHref ? 'outline' : 'default'}
            className="w-full sm:w-auto"
        >
            <Link href={backHref}>{backLabel}</Link>
        </Button>
        {fixMistakesHref && (
            <Button asChild icon={Target} className="w-full sm:w-auto">
                <Link href={fixMistakesHref}>Popraw błędy</Link>
            </Button>
        )}
    </div>
);
