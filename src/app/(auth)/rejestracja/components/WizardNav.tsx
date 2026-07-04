import Link from 'next/link';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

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
    const t = useTranslations('auth.register');
    const tCommon = useTranslations('common');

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
                    {isFirst ? t('backToLogin') : t('back')}
                </Button>

                {!isLast ? (
                    <Button
                        type="button"
                        className="flex-1"
                        onClick={onNext}
                        disabled={pending}
                    >
                        {t('next')}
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
                                {t('submitting')}
                            </>
                        ) : (
                            t('submit')
                        )}
                    </Button>
                )}
            </div>

            <p className="text-muted-foreground pt-4 text-center text-sm">
                {t('haveAccountQuestion')}{' '}
                <Link
                    href="/logowanie"
                    className="text-primary font-bold hover:underline"
                >
                    {tCommon('signIn')}
                </Link>
            </p>
        </>
    );
};
