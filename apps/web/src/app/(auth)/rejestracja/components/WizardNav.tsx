import Link from 'next/link';

import { ArrowLeft, ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { authRoutes } from '@/lib/routes';

interface WizardNavProps {
    isFirst: boolean;
    isLast: boolean;
    pending: boolean;
    onBack: () => void;
    onNext: () => void;
}

export const WizardNav = ({
    isFirst,
    isLast,
    pending,
    onBack,
    onNext,
}: WizardNavProps) => {
    return (
        <>
            <div className="flex gap-3 pt-2">
                <Button
                    type="button"
                    variant="outline"
                    icon={ArrowLeft}
                    onClick={onBack}
                    disabled={pending}
                >
                    {isFirst ? 'Powrót' : 'Wstecz'}
                </Button>

                {/* Distinct keys, so React mounts a new node instead of
                    flipping type="button" to type="submit" on the one that was
                    just clicked: the browser applies the default action after
                    propagation, reading the type it has by then, and the last
                    "Dalej" click would submit the form it just turned into. */}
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

            <p className="text-muted-foreground pt-4 text-center text-sm">
                Masz już konto?{' '}
                <Link
                    href={authRoutes.login.format()}
                    // The answer at the end of a sentence: padding would
                    // stretch the line, so the reach grows around it.
                    className="text-primary-text relative font-bold hover:underline max-sm:after:absolute max-sm:after:-inset-x-2 max-sm:after:-inset-y-[13px] max-sm:after:content-['']"
                >
                    Zaloguj się
                </Link>
            </p>
        </>
    );
};
