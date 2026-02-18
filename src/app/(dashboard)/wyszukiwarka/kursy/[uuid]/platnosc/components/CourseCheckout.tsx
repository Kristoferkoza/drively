'use client';

import { useMemo, useState } from 'react';

import { toast } from 'sonner';

import type { LicenseCategoryCode } from '@/lib/category';

import type { CourseExtra, SchoolCourse } from '../../lib/schemas';
import { CheckoutHeader } from './CheckoutHeader';
import { OrderSummaryCard } from './OrderSummaryCard';
import { PayCTA } from './PayCTA';
import { SecurityNote } from './SecurityNote';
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

        // Mock payment processing
        await new Promise((r) => setTimeout(r, 1200));

        toast.success('Płatność zakończona sukcesem 🎉', {
            description: `Zapisano na kurs ${category}.`,
        });

        setIsProcessing(false);

        // TODO: docelowy redirect po udanej płatności
        // router.push(`/wyszukiwarka/kursy/${course.uuid}/sukces`);
    };

    return (
        <div className="mx-auto w-full space-y-6 px-4">
            <CheckoutHeader courseUuid={course.uuid} />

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

            <SecurityNote />

            <PayCTA
                totalPrice={totalPrice}
                canProceed={canProceed}
                isProcessing={isProcessing}
                onPay={handlePay}
            />
        </div>
    );
};
