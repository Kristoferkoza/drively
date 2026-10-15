import { ArrowLeft, ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

interface WizardNavProps {
    isFirst: boolean;
    isLast: boolean;
    pending: boolean;
    onBack: () => void;
    onNext: () => void;
}

// The page header carries the one way to sign in, so the first step has no
// back button that would be a second.
export const WizardNav = ({
    isFirst,
    isLast,
    pending,
    onBack,
    onNext,
}: WizardNavProps) => {
    return (
        <div className="flex gap-3 pt-2">
            {!isFirst && (
                <Button
                    type="button"
                    variant="outline"
                    icon={ArrowLeft}
                    onClick={onBack}
                    disabled={pending}
                >
                    Wstecz
                </Button>
            )}

            {/* Distinct keys, so React mounts a new node instead of flipping this one to submit:
                the browser runs the default action with the type the button has after the click,
                and the last "Dalej" would submit the form. */}
            {!isLast ? (
                <Button
                    key="next"
                    type="button"
                    icon={ArrowRight}
                    iconPosition="end"
                    className="flex-1"
                    onClick={onNext}
                    disabled={pending}
                >
                    Dalej
                </Button>
            ) : (
                <Button
                    key="submit"
                    type="submit"
                    className="flex-1"
                    disabled={pending}
                >
                    {pending ? (
                        <>
                            <Spinner />
                            Tworzenie konta...
                        </>
                    ) : (
                        'Utwórz konto'
                    )}
                </Button>
            )}
        </div>
    );
};
