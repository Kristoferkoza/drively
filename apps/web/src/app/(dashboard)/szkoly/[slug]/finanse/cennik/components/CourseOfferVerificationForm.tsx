'use client';

import {
    CheckboxFormField,
    DatePickerFormField,
    InputFormField,
    SingleSelectFormField,
} from '@/components/form-fields';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import { isModuleEnabled } from '@/lib/feature-flags';
import { safeGet } from '@/utils/safe-get';

import { updateCourseOfferVerification } from '../lib/actions';
import {
    COURSE_OFFER_PRICE_SOURCES,
    COURSE_OFFER_PRICE_SOURCE_LABELS,
    COURSE_OFFER_SCOPE_ITEMS,
    COURSE_OFFER_SCOPE_LABELS,
    courseOfferVerificationFormSchema,
    type CourseOfferVerificationFormInput,
} from '../lib/schemas';
import { CourseOfferSectionForm } from './CourseOfferSectionForm';

const PRICE_SOURCE_OPTIONS = COURSE_OFFER_PRICE_SOURCES.map((value) => ({
    value,
    label: safeGet(COURSE_OFFER_PRICE_SOURCE_LABELS, value) ?? value,
}));

interface CourseOfferVerificationFormProps {
    defaultFormValues: CourseOfferVerificationFormInput;
    canEdit: boolean;
    // Rendered from the page, not held in form state: every offer write refreshes it.
    updatedAt: string;
}

// Two switches per scope item on purpose: whether the school answered at all, and
// what the answer is. The comparison must not treat an empty field as a refusal,
// so silence has to be expressible.
export const CourseOfferVerificationForm = ({
    defaultFormValues,
    canEdit,
    updatedAt,
}: CourseOfferVerificationFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: updateCourseOfferVerification,
            schema: courseOfferVerificationFormSchema,
            defaultFormValues,
        });

    useFormStateToast(state);

    return (
        <CourseOfferSectionForm
            title="Weryfikacja ceny"
            description="Skąd pochodzi cena, kiedy startuje najbliższy kurs i co cena zawiera."
            canEdit={canEdit}
            pending={pending}
            submitLabel="Zapisz weryfikację"
            form={form}
            formRef={formRef}
            handleSubmit={handleSubmit}
        >
            <div className="space-y-4">
                <input
                    type="hidden"
                    name="expectedUpdatedAt"
                    value={updatedAt}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                    <SingleSelectFormField
                        control={form.control}
                        name="priceSource"
                        label="Skąd pochodzi cena"
                        options={PRICE_SOURCE_OPTIONS}
                        description={
                            isModuleEnabled('marketplace')
                                ? 'Porównywarka pokazuje tylko oferty, które mają podane źródło ceny.'
                                : undefined
                        }
                    />
                    <DatePickerFormField
                        control={form.control}
                        name="nextCourseStart"
                        label="Najbliższy start kursu"
                        placeholder="Data startu"
                        description="Zostaw puste, jeśli termin nie jest ustalony."
                    />
                </div>

                <fieldset className="space-y-3">
                    <legend className="text-sm font-bold">
                        Co zawiera cena
                    </legend>
                    <p className="text-muted-foreground text-sm">
                        Zaznacz „Odpowiadam" tylko przy pozycjach, o których
                        wiesz. Pozycja bez odpowiedzi nie jest liczona jako
                        wykluczona.
                    </p>

                    {COURSE_OFFER_SCOPE_ITEMS.map((item, index) => {
                        const label =
                            safeGet(COURSE_OFFER_SCOPE_LABELS, item) ?? item;

                        return (
                            <div key={item} className="space-y-2 border-t pt-3">
                                <div className="grid items-center gap-2 sm:grid-cols-[1fr_auto_auto]">
                                    <span className="text-sm">{label}</span>
                                    <input
                                        type="hidden"
                                        name={`scopeItems.${index}.item`}
                                        value={item}
                                    />
                                    <CheckboxFormField
                                        control={form.control}
                                        name={`scopeItems.${index}.answered`}
                                        label="Odpowiadam"
                                        className="items-center p-2"
                                        checkboxClassName="mt-0"
                                        contentClassName="space-y-0"
                                    />
                                    <CheckboxFormField
                                        control={form.control}
                                        name={`scopeItems.${index}.isIncluded`}
                                        label="W cenie"
                                        className="items-center p-2"
                                        checkboxClassName="mt-0"
                                        contentClassName="space-y-0"
                                    />
                                </div>
                                <InputFormField
                                    control={form.control}
                                    name={`scopeItems.${index}.note`}
                                    label={`Uwaga do: ${label}`}
                                    showLabel={false}
                                    placeholder="Uwaga (opcjonalnie)"
                                />
                            </div>
                        );
                    })}
                </fieldset>
            </div>
        </CourseOfferSectionForm>
    );
};
