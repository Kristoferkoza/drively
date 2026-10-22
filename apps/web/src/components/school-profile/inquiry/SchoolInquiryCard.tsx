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

import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import { HoneypotField } from '@/lib/forms/HoneypotField';
import { useFunnelStep } from '@/lib/funnel/use-funnel-step';

import { submitStudentInquiry } from './actions';
import { resolveDefaultInquiryCategory } from './default-category';
import { studentInquirySchema } from './schemas';

interface SchoolInquiryCardProps {
    schoolUuid: string;
    schoolName: string;
    categories: string[];
    /** Set when the card stands next to one offer, so the category comes from that offer. */
    courseOffer?: { uuid: string; name: string };
}

// A plain question to the school, or a place in the queue for the one offer the
// card stands next to: same fields, the words of each mode kept together.
const COPY = {
    inquiry: (schoolName: string) => ({
        title: 'Zapytaj o kurs',
        successHeading: 'Zapytanie wysłane',
        successDescription: `${schoolName} dostała Twoje pytanie i odezwie się na podany kontakt. Nie zapisaliśmy Cię na kurs, to było tylko pytanie.`,
        formLabel: `Zapytanie do szkoły ${schoolName}`,
        placeholder: 'Np. kiedy startuje najbliższy kurs wieczorowy?',
        dataNote: `Telefon albo e-mail, wystarczy jedno, szkoła odpowie tym kanałem. Podane dane trafiają wyłącznie do szkoły ${schoolName} i służą wyłącznie odpowiedzi na to pytanie.`,
        button: 'Wyślij zapytanie',
    }),
    waitingList: (schoolName: string, offerName: string) => ({
        title: 'Zapisz się na listę oczekujących',
        successHeading: 'Jesteś na liście',
        successDescription: `${schoolName} odezwie się na podany kontakt, gdy zwolni się miejsce. Nie rezerwujemy miejsca i nie pobraliśmy żadnej opłaty.`,
        formLabel: `Lista oczekujących: ${offerName}`,
        placeholder: 'Np. mogę zacząć w każdym terminie.',
        dataNote: `Telefon albo e-mail, wystarczy jedno, szkoła odpowie tym kanałem. Podane dane trafiają wyłącznie do szkoły ${schoolName} i służą wyłącznie powiadomieniu o wolnym miejscu.`,
        button: 'Zapisz mnie na listę',
    }),
};

/** For the learner who is not ready to buy: no account, no payment, four fields. */
export const SchoolInquiryCard = ({
    schoolUuid,
    schoolName,
    categories,
    courseOffer,
}: SchoolInquiryCardProps) => {
    const copy = courseOffer
        ? COPY.waitingList(schoolName, courseOffer.name)
        : COPY.inquiry(schoolName);
    const defaultCategory = resolveDefaultInquiryCategory(
        categories,
        courseOffer !== undefined,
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

    // The leave-a-phone-or-an-email rule lives on `phone` (schemas.ts), so
    // revalidating `phone` whenever `email` changes clears a now-stale message.
    const email = useWatch({ control: form.control, name: 'email' });
    useEffect(() => {
        if (form.formState.submitCount === 0) return;
        void form.trigger('phone');
    }, [email, form]);

    return (
        <Card className="h-fit">
            <CardHeader>
                <CardTitle>{copy.title}</CardTitle>
            </CardHeader>
            <CardContent>
                {state.success ? (
                    <div role="status" className="space-y-2 text-center">
                        <CheckCircle2Icon
                            aria-hidden="true"
                            className="text-primary mx-auto size-8"
                        />
                        <p className="font-bold">{copy.successHeading}</p>
                        <p className="text-muted-foreground text-sm">
                            {copy.successDescription}
                        </p>
                    </div>
                ) : (
                    <Form {...form}>
                        <form
                            method="post"
                            onSubmit={handleSubmit}
                            ref={formRef}
                            className="space-y-4"
                            aria-label={copy.formLabel}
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

                            <HoneypotField id="inquiry-website" />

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
                            {courseOffer ? (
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
                                placeholder={copy.placeholder}
                                rows={3}
                            />

                            <p className="text-muted-foreground text-xs">
                                {copy.dataNote}
                            </p>

                            <Button
                                type="submit"
                                icon={MessageSquare}
                                loading={pending}
                                className="w-full"
                            >
                                {pending ? 'Wysyłamy…' : copy.button}
                            </Button>
                        </form>
                    </Form>
                )}
            </CardContent>
        </Card>
    );
};
