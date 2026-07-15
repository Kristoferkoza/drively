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
                    disabled={pending}
                >
                    <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                    {isFirst ? 'Powrót' : 'Wstecz'}
                </Button>

                {!isLast ? (
                    <Button
                        type="button"
                        className="flex-1"
                        onClick={onNext}
                        disabled={pending}
                    >
                        Dalej
                        <ArrowRight
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                    </Button>
                ) : (
                    <Button type="submit" className="flex-1" disabled={pending}>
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
                    href="/logowanie"
                    className="text-primary-text font-bold hover:underline"
                >
                    Zaloguj się
                </Link>
            </p>
        </>
    );
};
