'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import type { LicenseCategoryCode } from '@/lib/category';
import { appendQueryString, searchRoutes } from '@/lib/routes';

import type { CourseExtra, SchoolCourse } from '../../lib/schemas';
import { createCourseEnrollmentAction } from '../lib/actions';
import { courseCheckoutSchema, type CourseCheckoutInput } from '../lib/schemas';
import { CheckoutHeader } from './CheckoutHeader';
import { OrderSummaryCard } from './OrderSummaryCard';
import { PayCTA } from './PayCTA';
import { TermsCard } from './TermsCard';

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
    const [, startTransition] = useTransition();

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

    const handleEnrollment = (values: CourseCheckoutInput) => {
        if (isProcessing) return;

        setIsProcessing(true);

        startTransition(async () => {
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
                        <Input
                            id="course-promotion-code"
                            placeholder="np. KURS-TEORIA7"
                            maxLength={40}
                            {...form.register('promotionCode', {
                                setValueAs: (value) =>
                                    typeof value === 'string'
                                        ? value.trim().toUpperCase()
                                        : value,
                            })}
                        />
                        <p className="text-muted-foreground text-xs">
                            Kod może obniżyć cenę kursu albo dodać bonusowy
                            dostęp, na przykład tydzień teorii.
                        </p>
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
