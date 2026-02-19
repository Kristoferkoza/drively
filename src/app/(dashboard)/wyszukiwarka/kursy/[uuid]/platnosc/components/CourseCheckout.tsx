'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import type { LicenseCategoryCode } from '@/lib/category';

import type { CourseExtra, SchoolCourse } from '../../lib/schemas';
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
    const [acceptedTerms, setAcceptedTerms] = useState(false);
    const [acceptedPolicy, setAcceptedPolicy] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    const router = useRouter();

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

    const canProceed = acceptedTerms && acceptedPolicy;

    const handlePay = async () => {
        if (!canProceed || isProcessing) return;

        setIsProcessing(true);

        try {
            // Mock payment processing
            await new Promise((r) => setTimeout(r, 3200));

            // Mock result (np. 70% success)
            const isSuccess = Math.random() < 0.7;

            if (!isSuccess) {
                throw new Error('Mock payment failed');
            }

            router.push(`/wyszukiwarka/kursy/${course.uuid}/platnosc/sukces`);
        } catch {
            toast.error('Płatność nie powiodła się', {
                description:
                    'Nie udało się dokończyć zapisu na kurs. Spróbuj ponownie za chwilę lub wybierz inną metodę płatności.',
            });
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="mx-auto w-full space-y-6 px-4">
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

            <TermsCard
                acceptedTerms={acceptedTerms}
                setAcceptedTerms={setAcceptedTerms}
                acceptedPolicy={acceptedPolicy}
                setAcceptedPolicy={setAcceptedPolicy}
            />

            <PayCTA
                totalPrice={totalPrice}
                canProceed={canProceed}
                isProcessing={isProcessing}
                onPay={handlePay}
            />
        </div>
    );
};
