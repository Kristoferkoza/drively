'use client';

import { useEffect } from 'react';

import { CheckCircle2Icon, MessageSquare } from 'lucide-react';
import { useWatch } from 'react-hook-form';

import { ErrorBox } from '@/components/ErrorBox';
import {
    InputFormField,
    PhoneFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { useFunnelStep } from '@/lib/funnel/useFunnelStep';

import { submitStudentInquiry } from './actions';
import { resolveDefaultInquiryCategory } from './default-category';
import { studentInquirySchema } from './schemas';

interface SchoolInquiryCardProps {
    schoolUuid: string;
    schoolName: string;
    categories: string[];
    /**
     * Set when the card stands next to one full offer (L26-MKT-04). The same
     * act - somebody leaving a way to be called back - with a different reason,
     * so it is the same form with the category taken from the offer.
     */
    courseOffer?: { uuid: string; name: string };
}

/**
 * Ask a school a question without enrolling (L26-MKT-01).
 *
 * The whole point is the learner who is not ready to buy: no account, no
 * payment, no full form. Four fields, and the send button is the only outcome.
 */
export const SchoolInquiryCard = ({
    schoolUuid,
    schoolName,
    categories,
    courseOffer,
}: SchoolInquiryCardProps) => {
    const isWaitingList = courseOffer !== undefined;
    const defaultCategory = resolveDefaultInquiryCategory(
        categories,
        isWaitingList,
    );
    const { form, formRef, handleSubmit, pending, state } =
        useHookFormActionState({
            action: submitStudentInquiry,
            schema: studentInquirySchema,
            defaultFormValues: {
                schoolUuid,
                name: '',
                category: defaultCategory,
                courseOfferUuid: courseOffer?.uuid ?? '',
                phone: '',
                email: '',
                message: '',
            },
        });

    // A sent inquiry is a funnel step of its own: it is the one conversion this
    // page offers to a learner who is not ready to buy yet.
    useFunnelStep('LEAD_SUBMITTED', state.success ? schoolUuid : null, {
        schoolUuid,
        category: form.getValues('category'),
    });

    // The "leave a phone or an email" rule lives on `phone` (schemas.ts), so
    // typing a valid email after a failed submit leaves its now-stale message
    // on screen until the phone field itself is touched (QA-DESIGN-057).
    // Revalidating `phone` whenever `email` changes keeps the two in step.
    const email = useWatch({ control: form.control, name: 'email' });
    useEffect(() => {
        if (form.formState.submitCount === 0) return;
        void form.trigger('phone');
    }, [email, form]);

    return (
        <Card className="h-fit">
            <CardHeader>
                <CardTitle>
                    {isWaitingList
                        ? 'Zapisz się na listę oczekujących'
                        : 'Zapytaj o kurs'}
                </CardTitle>
            </CardHeader>
            <CardContent>
                {state.success ? (
                    <div role="status" className="space-y-2 text-center">
                        <CheckCircle2Icon
                            aria-hidden="true"
                            className="text-primary mx-auto size-8"
                        />
                        <p className="font-bold">
                            {isWaitingList
                                ? 'Jesteś na liście'
                                : 'Zapytanie wysłane'}
                        </p>
                        <p className="text-muted-foreground text-sm">
                            {isWaitingList
                                ? `${schoolName} odezwie się na podany kontakt, gdy zwolni się miejsce. Nie rezerwujemy miejsca i nie pobraliśmy żadnej opłaty.`
                                : `${schoolName} dostała Twoje pytanie i odezwie się na podany kontakt. Nie zapisaliśmy Cię na kurs, to było tylko pytanie.`}
                        </p>
                    </div>
                ) : (
                    <Form {...form}>
                        <form
                            method="post"
                            onSubmit={handleSubmit}
                            ref={formRef}
                            className="space-y-4"
                            aria-label={
                                isWaitingList
                                    ? `Lista oczekujących: ${courseOffer.name}`
                                    : `Zapytanie do szkoły ${schoolName}`
                            }
                            noValidate
                        >
                            <input
                                type="hidden"
                                name="schoolUuid"
                                value={schoolUuid}
                            />
                            {courseOffer && (
                                <input
                                    type="hidden"
                                    name="courseOfferUuid"
                                    value={courseOffer.uuid}
                                />
                            )}

                            {/* Bot honeypot, hidden from humans and screen readers. */}
                            <div aria-hidden="true" className="hidden">
                                <label htmlFor="inquiry-website">
                                    Nie wypełniaj tego pola
                                </label>
                                <input
                                    id="inquiry-website"
                                    name="website"
                                    type="text"
                                    tabIndex={-1}
                                    autoComplete="off"
                                />
                            </div>

                            {state.message && (
                                <ErrorBox>{state.message}</ErrorBox>
                            )}

                            <InputFormField
                                control={form.control}
                                name="name"
                                label="Imię"
                                autoComplete="given-name"
                            />

                            {/* A queue entry is for one named offer, so the
                                category is that offer's and asking again would
                                only create a way for them to disagree. */}
                            {isWaitingList ? (
                                <p className="text-muted-foreground text-sm">
                                    Kurs: {courseOffer.name}
                                </p>
                            ) : (
                                <SingleSelectFormField
                                    control={form.control}
                                    name="category"
                                    label="Kategoria"
                                    options={categories.map((code) => ({
                                        value: code,
                                        label: `Kategoria ${code}`,
                                    }))}
                                    placeholder="Wybierz kategorię"
                                    showClearOption={false}
                                />
                            )}

                            <PhoneFormField
                                control={form.control}
                                name="phone"
                                label="Telefon"
                            />

                            <InputFormField
                                control={form.control}
                                name="email"
                                label="E-mail"
                                type="email"
                                autoComplete="email"
                            />

                            <TextareaFormField
                                control={form.control}
                                name="message"
                                label="Wiadomość"
                                placeholder={
                                    isWaitingList
                                        ? 'Np. mogę zacząć w każdym terminie.'
                                        : 'Np. kiedy startuje najbliższy kurs wieczorowy?'
                                }
                                rows={3}
                            />

                            <p className="text-muted-foreground text-xs">
                                Telefon albo e-mail, wystarczy jedno, szkoła
                                odpowie tym kanałem. Podane dane trafiają
                                wyłącznie do szkoły {schoolName} i służą
                                wyłącznie{' '}
                                {isWaitingList
                                    ? 'powiadomieniu o wolnym miejscu'
                                    : 'odpowiedzi na to pytanie'}
                                .
                            </p>

                            <Button
                                type="submit"
                                icon={MessageSquare}
                                loading={pending}
                                className="w-full"
                            >
                                {pending
                                    ? 'Wysyłamy…'
                                    : isWaitingList
                                      ? 'Zapisz mnie na listę'
                                      : 'Wyślij zapytanie'}
                            </Button>
                        </form>
                    </Form>
                )}
            </CardContent>
        </Card>
    );
};
