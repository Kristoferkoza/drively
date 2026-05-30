'use client';

import { useTransition } from 'react';

import { Check } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

import { completeLessonAction } from '../../lib/actions';

interface CompleteLessonButtonProps {
    schoolUuid: string;
    lessonUuid: string;
}

export const CompleteLessonButton = ({
    schoolUuid,
    lessonUuid,
}: CompleteLessonButtonProps) => {
    const [pending, startTransition] = useTransition();

    const handleComplete = () => {
        startTransition(async () => {
            const result = await completeLessonAction(schoolUuid, lessonUuid);

            if (result.success) {
                toast.success(
                    result.message ??
                        'Lekcja została oznaczona jako zakończona.',
                );
            } else {
                toast.error(
                    result.message ??
                        'Nie udało się oznaczyć lekcji jako zakończonej.',
                );
            }
        });
    };

    return (
        <Button
            type="button"
            variant="success"
            size="xs"
            disabled={pending}
            onClick={handleComplete}
        >
            <Check className="size-4" />
            {pending ? 'Kończenie...' : 'Zakończ'}
        </Button>
    );
};
