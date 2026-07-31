'use client';

import { CheckCircle2Icon, MessageSquare } from 'lucide-react';

import { ErrorBox } from '@/components/ErrorBox';
import {
    InputFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { useFunnelStep } from '@/lib/funnel/useFunnelStep';

import { submitStudentInquiry } from '../lib/inquiry-actions';
import { studentInquirySchema } from '../lib/inquiry-schemas';

interface PublicSchoolInquiryCardProps {
    schoolUuid: string;
    schoolName: string;
    categories: string[];
}

/**
 * Ask a school a question without enrolling (L26-MKT-01).
 *
 * The whole point is the learner who is not ready to buy: no account, no
 * payment, no full form. Four fields, and the send button is the only outcome.
 */
export const PublicSchoolInquiryCard = ({
    schoolUuid,
    schoolName,
    categories,
}: PublicSchoolInquiryCardProps) => {
    const defaultCategory = categories[0] ?? '';
    const { form, formRef, handleSubmit, pending, state } =
        useHookFormActionState({
            action: submitStudentInquiry,
            schema: studentInquirySchema,
            defaultFormValues: {
                schoolUuid,
                name: '',
                category: defaultCategory,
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

    return (
        <Card className="h-fit">
            <CardHeader>
                <CardTitle>Zapytaj o kurs</CardTitle>
            </CardHeader>
            <CardContent>
                {state.success ? (
                    <div role="status" className="space-y-2 text-center">
                        <CheckCircle2Icon
                            aria-hidden="true"
                            className="text-primary mx-auto size-8"
                        />
                        <p className="font-bold">Zapytanie wysłane</p>
                        <p className="text-muted-foreground text-sm">
                            {schoolName} dostała Twoje pytanie i odezwie się na
                            podany kontakt. Nie zapisaliśmy Cię na kurs, to było
                            tylko pytanie.
                        </p>
                    </div>
                ) : (
                    <Form {...form}>
                        <form
                            onSubmit={handleSubmit}
                            ref={formRef}
                            className="space-y-4"
                            aria-label={`Zapytanie do szkoły ${schoolName}`}
                            noValidate
                        >
                            <input
                                type="hidden"
                                name="schoolUuid"
                                value={schoolUuid}
                            />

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

                            {state.message ? (
                                <ErrorBox>{state.message}</ErrorBox>
                            ) : null}

                            <InputFormField
                                control={form.control}
                                name="name"
                                label="Imię"
                                autoComplete="given-name"
                            />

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

                            <InputFormField
                                control={form.control}
                                name="phone"
                                label="Telefon"
                                type="tel"
                                autoComplete="tel"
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
                                placeholder="Np. kiedy startuje najbliższy kurs wieczorowy?"
                                rows={3}
                            />

                            <p className="text-muted-foreground text-xs">
                                Telefon albo e-mail — wystarczy jedno, szkoła
                                odpowie tym kanałem. Podane dane trafiają
                                wyłącznie do szkoły {schoolName} i służą
                                wyłącznie odpowiedzi na to pytanie.
                            </p>

                            <Button
                                type="submit"
                                disabled={pending}
                                className="w-full"
                            >
                                {pending ? (
                                    <Spinner />
                                ) : (
                                    <MessageSquare
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                )}
                                {pending ? 'Wysyłamy…' : 'Wyślij zapytanie'}
                            </Button>
                        </form>
                    </Form>
                )}
            </CardContent>
        </Card>
    );
};
