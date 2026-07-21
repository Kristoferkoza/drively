'use client';

import { CheckCircle2Icon } from 'lucide-react';

import { ErrorBox } from '@/components/ErrorBox';
import {
    CheckboxFormField,
    InputFormField,
    SingleSelectFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { submitSchoolLead } from '../lib/actions';
import {
    LEAD_CITY_OPTIONS,
    LEAD_INSTRUCTOR_COUNT_OPTIONS,
    LEAD_INTEREST_FIELDS,
    schoolLeadSchema,
} from '../lib/schemas';

export const SchoolLeadForm = ({ source }: { source: string }) => {
    const { form, formRef, handleSubmit, pending, state } =
        useHookFormActionState({
            action: submitSchoolLead,
            schema: schoolLeadSchema,
            defaultFormValues: {
                schoolName: '',
                city: '',
                cityOther: '',
                contactName: '',
                phone: '',
                email: '',
                instructorCount: '',
                interestMoreStudents: false,
                interestSchoolSystem: false,
                interestOnlinePayments: false,
                interestOther: false,
                contactConsent: false,
                marketingConsent: false,
            },
        });

    if (state.success) {
        return (
            <div
                role="status"
                className="border-border bg-card space-y-3 rounded-xl border p-6 text-center"
            >
                <CheckCircle2Icon
                    aria-hidden="true"
                    className="text-primary mx-auto size-8"
                />
                <p className="font-archivo text-xl font-bold">
                    Zgłoszenie przyjęte
                </p>
                <p className="text-muted-foreground text-sm">
                    Odezwiemy się telefonicznie w ciągu jednego dnia roboczego.
                    Rozmowa jest bez zobowiązań — chcemy poznać, jak działa
                    Wasza szkoła.
                </p>
            </div>
        );
    }

    return (
        <Form {...form}>
            <form
                onSubmit={handleSubmit}
                ref={formRef}
                className="space-y-5"
                aria-label="Formularz zgłoszenia szkoły jazdy"
                noValidate
            >
                <input type="hidden" name="source" value={source} />

                {/* Pułapka na boty — ukryta przed człowiekiem i przed czytnikiem ekranu. */}
                <div aria-hidden="true" className="hidden">
                    <label htmlFor="lead-website">
                        Nie wypełniaj tego pola
                    </label>
                    <input
                        id="lead-website"
                        name="website"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                    />
                </div>

                {state.message ? <ErrorBox>{state.message}</ErrorBox> : null}

                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                        <InputFormField
                            control={form.control}
                            name="schoolName"
                            label="Nazwa szkoły"
                            autoComplete="organization"
                        />
                    </div>

                    <SingleSelectFormField
                        control={form.control}
                        name="city"
                        label="Miasto"
                        options={LEAD_CITY_OPTIONS}
                        placeholder="Wybierz miasto"
                        showClearOption={false}
                    />

                    {form.watch('city') === 'OTHER' ? (
                        <InputFormField
                            control={form.control}
                            name="cityOther"
                            label="W jakim mieście działacie?"
                            autoComplete="address-level2"
                        />
                    ) : null}

                    <InputFormField
                        control={form.control}
                        name="contactName"
                        label="Osoba kontaktowa"
                        autoComplete="name"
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

                    <div className="sm:col-span-2">
                        <SingleSelectFormField
                            control={form.control}
                            name="instructorCount"
                            label="Liczba instruktorów"
                            options={LEAD_INSTRUCTOR_COUNT_OPTIONS}
                            placeholder="Wybierz przedział"
                            showClearOption={false}
                        />
                    </div>
                </div>

                <fieldset className="space-y-2">
                    <legend className="text-sm">
                        Czego szukacie?{' '}
                        <span className="text-muted-foreground">
                            (opcjonalnie)
                        </span>
                    </legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                        {LEAD_INTEREST_FIELDS.map((field) => (
                            <CheckboxFormField
                                key={field.name}
                                control={form.control}
                                name={field.name}
                                label={field.label}
                                className="rounded-none border-0 p-0"
                                labelClassName="cursor-pointer text-sm"
                            />
                        ))}
                    </div>
                </fieldset>

                <div className="space-y-3">
                    <CheckboxFormField
                        control={form.control}
                        name="contactConsent"
                        label="Zgadzam się na kontakt telefoniczny i e-mailowy w sprawie współpracy z Drively."
                        className="rounded-none border-0 p-0"
                        labelClassName="cursor-pointer text-sm leading-relaxed"
                    />
                    <CheckboxFormField
                        control={form.control}
                        name="marketingConsent"
                        label="Chcę dostawać informacje o nowościach dla szkół (opcjonalnie)."
                        className="rounded-none border-0 p-0"
                        labelClassName="text-muted-foreground cursor-pointer text-sm leading-relaxed"
                    />
                </div>

                <Button
                    type="submit"
                    disabled={pending}
                    className="w-full sm:w-auto"
                >
                    {pending ? <Spinner /> : null}
                    {pending ? 'Wysyłamy…' : 'Chcę porozmawiać'}
                </Button>
            </form>
        </Form>
    );
};
