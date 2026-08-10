import Link from 'next/link';

import { RotateCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface TheoryPracticeResultActionsProps {
    backHref: string;
    backLabel: string;
    restartLabel: string;
    onRestart: () => void;
}

export const TheoryPracticeResultActions = ({
    backHref,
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
        <Button asChild className="w-full sm:w-auto">
            <Link href={backHref}>{backLabel}</Link>
        </Button>
    </div>
);
