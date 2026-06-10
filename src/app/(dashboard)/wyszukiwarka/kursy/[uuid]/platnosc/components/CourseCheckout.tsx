'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import type { LicenseCategoryCode } from '@/lib/category';
import { formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import type { PaymentPromotionCodePreview } from '@/lib/payments/schemas';
import { appendQueryString, searchRoutes } from '@/lib/routes';

import type { CourseExtra, SchoolCourse } from '../../lib/schemas';
import { createCourseEnrollmentAction } from '../lib/actions';
import { courseCheckoutSchema, type CourseCheckoutInput } from '../lib/schemas';
import { CheckoutHeader } from './CheckoutHeader';
import { OrderSummaryCard } from './OrderSummaryCard';
import { PayCTA } from './PayCTA';
import { TermsCard } from './TermsCard';

const buildPromotionRestrictionLabels = (
    preview: PaymentPromotionCodePreview,
) => {
    const restrictions = preview.restrictions;
    const labels: string[] = [];

    if (restrictions.minimumAmount > 0) {
        labels.push(
            `Minimalna kwota: ${formatMoney(restrictions.minimumAmount, {
                currency: preview.currency,
            })}`,
        );
    }

    if (restrictions.appliesToPriceLabel) {
        labels.push(`Plan: ${restrictions.appliesToPriceLabel}`);
    } else if (restrictions.appliesToProductName) {
        labels.push(`Produkt: ${restrictions.appliesToProductName}`);
    } else if (restrictions.appliesToProductType) {
        labels.push(`Typ produktu: ${restrictions.appliesToProductType}`);
    }

    if (restrictions.sourceType) {
        labels.push(
            restrictions.sourceId
                ? `Źródło: ${restrictions.sourceType} / ${restrictions.sourceId}`
                : `Źródło: ${restrictions.sourceType}`,
        );
    }

    if (restrictions.endsAt) {
        labels.push(`Ważny do: ${formatDateTime(restrictions.endsAt)}`);
    }

    if (restrictions.maxRedemptionsPerUser > 0) {
        labels.push(
            `Limit na użytkownika: ${restrictions.maxRedemptionsPerUser}`,
        );
    }

    if (restrictions.maxRedemptions != null) {
        labels.push(`Limit globalny: ${restrictions.maxRedemptions}`);
    }

    return labels;
};

interface CourseCheckoutProps {
    course: SchoolCourse;
    category: LicenseCategoryCode;
    selectedInstructorUuid: string | null;
    selectedExtraUuids: string[];
}

export const CourseCheckout = ({
    course,
    category,
    selectedInstructorUuid,
    selectedExtraUuids,
}: CourseCheckoutProps) => {
    const [isProcessing, setIsProcessing] = useState(false);
    const [isPreviewPending, startPreviewTransition] = useTransition();
    const [, startEnrollmentTransition] = useTransition();
    const [promotionPreview, setPromotionPreview] =
        useState<PaymentPromotionCodePreview | null>(null);
    const [promotionError, setPromotionError] = useState('');

    const router = useRouter();

    const form = useForm<CourseCheckoutInput>({
        resolver: zodResolver(courseCheckoutSchema),
        defaultValues: {
            acceptedTerms: false,
            acceptedPolicy: false,
            promotionCode: '',
        },
    });

    const [acceptedTerms, acceptedPolicy] = useWatch({
        control: form.control,
        name: ['acceptedTerms', 'acceptedPolicy'],
    });

    const extrasByUuid = useMemo(() => {
        return new Map(course.courseExtras.map((e) => [e.uuid, e]));
    }, [course.courseExtras]);

    const selectedExtras = useMemo(() => {
        return selectedExtraUuids
            .map((uuid) => extrasByUuid.get(uuid))
            .filter((e): e is CourseExtra => Boolean(e));
    }, [selectedExtraUuids, extrasByUuid]);

    const selectedInstructorName = useMemo(() => {
        if (!selectedInstructorUuid) return null;
        return (
            course.instructors.find((i) => i.uuid === selectedInstructorUuid)
                ?.name ?? null
        );
    }, [course.instructors, selectedInstructorUuid]);

    const totalPrice = useMemo(() => {
        const extrasTotal = selectedExtras.reduce((sum, e) => sum + e.price, 0);
        return course.price + extrasTotal;
    }, [course.price, selectedExtras]);

    const canProceed = acceptedTerms === true && acceptedPolicy === true;

    const promotionCodeField = form.register('promotionCode', {
        setValueAs: (value) =>
            typeof value === 'string' ? value.trim().toUpperCase() : value,
        onChange: () => {
            setPromotionPreview(null);
            setPromotionError('');
        },
    });

    const handlePromotionPreview = () => {
        const code = form.getValues('promotionCode')?.trim();
        if (!code) return;

        setPromotionPreview(null);
        setPromotionError('');
        startPreviewTransition(async () => {
            const response = await fetch(
                '/api/payments/promotion-codes/preview',
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        code,
                        sourceType: 'course_enrollment',
                        sourceUuid: course.uuid,
                        amount: totalPrice,
                    }),
                },
            );

            const data = await response.json().catch(() => null);
            if (!response.ok) {
                setPromotionError(
                    data?.message ||
                        'Nie udało się sprawdzić kodu promocyjnego.',
                );
                return;
            }

            setPromotionPreview(data as PaymentPromotionCodePreview);
        });
    };

    const handleEnrollment = (values: CourseCheckoutInput) => {
        if (isProcessing) return;

        setIsProcessing(true);

        startEnrollmentTransition(async () => {
            const result = await createCourseEnrollmentAction({
                courseUuid: course.uuid,
                selectedInstructorUuid,
                selectedExtraUuids,
                ...values,
            });

            if (!result.success) {
                setIsProcessing(false);
                toast.error('Nie udało się zapisać na kurs', {
                    description:
                        result.message ??
                        'Spróbuj ponownie za chwilę albo wybierz inny kurs.',
                });
                return;
            }

            const params = new URLSearchParams();
            if (result.enrollmentUuid) {
                params.set('enrollment', result.enrollmentUuid);
            }
            if (result.paymentReference) {
                params.set('payment', result.paymentReference);
            }

            const qs = params.toString();
            router.push(
                appendQueryString(
                    searchRoutes.courseCheckoutSuccess.format({
                        courseUuid: course.uuid,
                    }),
                    qs,
                ),
            );
        });
    };

    return (
        <Form {...form}>
            <form
                className="mx-auto w-full space-y-6 px-4"
                noValidate
                onSubmit={form.handleSubmit(handleEnrollment)}
            >
                <CheckoutHeader
                    courseUuid={course.uuid}
                    category={category}
                    selectedInstructorUuid={selectedInstructorUuid}
                    selectedExtraUuids={selectedExtraUuids}
                />

                <OrderSummaryCard
                    course={course}
                    category={category}
                    selectedExtras={selectedExtras}
                    selectedInstructorName={selectedInstructorName}
                    totalPrice={totalPrice}
                />

                <TermsCard control={form.control} />

                <div className="rounded-lg border p-4">
                    <div className="space-y-1">
                        <Label
                            htmlFor="course-promotion-code"
                            className="font-normal"
                        >
                            Kod promocyjny
                        </Label>
                        <div className="flex gap-2">
                            <Input
                                id="course-promotion-code"
                                placeholder="np. KURS-TEORIA7"
                                maxLength={40}
                                {...promotionCodeField}
                            />
                            <Button
                                type="button"
                                variant="outline"
                                disabled={isPreviewPending}
                                onClick={handlePromotionPreview}
                            >
                                {isPreviewPending ? 'Sprawdzam...' : 'Sprawdź'}
                            </Button>
                        </div>
                        <p className="text-muted-foreground text-xs">
                            Kod może obniżyć cenę kursu albo dodać bonusowy
                            dostęp, na przykład tydzień teorii.
                        </p>
                        {promotionPreview && (
                            <div className="bg-muted/30 text-muted-foreground rounded-lg border p-3 text-xs">
                                <p className="text-foreground font-bold">
                                    Kod {promotionPreview.code}:{' '}
                                    {promotionPreview.name}
                                </p>
                                {promotionPreview.discountAmount > 0 && (
                                    <p>
                                        Rabat{' '}
                                        {formatMoney(
                                            promotionPreview.discountAmount,
                                            {
                                                currency:
                                                    promotionPreview.currency,
                                            },
                                        )}
                                        . Do zapłaty:{' '}
                                        <span className="text-foreground font-bold">
                                            {formatMoney(
                                                promotionPreview.finalAmount,
                                                {
                                                    currency:
                                                        promotionPreview.currency,
                                                },
                                            )}
                                        </span>{' '}
                                        zamiast{' '}
                                        {formatMoney(
                                            promotionPreview.originalAmount,
                                            {
                                                currency:
                                                    promotionPreview.currency,
                                            },
                                        )}
                                        .
                                    </p>
                                )}
                                {promotionPreview.bonusEntitlementCode && (
                                    <p>
                                        Bonus:{' '}
                                        {promotionPreview.bonusEntitlementLabel}
                                        {promotionPreview.bonusDurationDays
                                            ? ` na ${promotionPreview.bonusDurationDays} dni`
                                            : ' bez daty końca'}
                                        .
                                    </p>
                                )}
                                {buildPromotionRestrictionLabels(
                                    promotionPreview,
                                ).length > 0 && (
                                    <div className="mt-2 space-y-1">
                                        <p className="text-foreground font-bold">
                                            Warunki kodu
                                        </p>
                                        <ul className="list-disc space-y-1 pl-4">
                                            {buildPromotionRestrictionLabels(
                                                promotionPreview,
                                            ).map((label) => (
                                                <li key={label}>{label}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        )}
                        {promotionError && (
                            <p className="text-destructive text-sm font-bold">
                                {promotionError}
                            </p>
                        )}
                    </div>
                </div>

                <PayCTA
                    totalPrice={totalPrice}
                    canProceed={canProceed}
                    isProcessing={isProcessing}
                />
            </form>
        </Form>
    );
};
