import Link from 'next/link';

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
                    onClick={onBack}
                    className="h-12 gap-2 rounded-xl"
                    disabled={pending}
                >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    {isFirst ? 'Powrót' : 'Wstecz'}
                </Button>

                {!isLast ? (
                    <Button
                        type="button"
                        className="h-12 flex-1 gap-2 rounded-xl"
                        onClick={onNext}
                        disabled={pending}
                    >
                        Dalej
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </Button>
                ) : (
                    <Button
                        type="submit"
                        className="h-12 flex-1 rounded-xl"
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
                    href="/auth/login"
                    className="text-primary font-bold hover:underline"
                >
                    Zaloguj się
                </Link>
            </p>
        </>
    );
};
