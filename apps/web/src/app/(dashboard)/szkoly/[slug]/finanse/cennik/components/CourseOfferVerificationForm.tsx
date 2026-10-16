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

import { updateCourseOfferVerification } from '../lib/actions';
import {
    courseOfferVerificationFormSchema,
    type CourseOfferVerificationFormInput,
} from '../lib/schemas';
import { CourseOfferSectionForm } from './CourseOfferSectionForm';

const PRICE_SOURCE_OPTIONS = [
    { value: 'SCHOOL_PANEL', label: 'Podane w panelu' },
    { value: 'PRICE_LIST', label: 'Z cennika szkoły' },
    { value: 'PHONE_CONFIRMED', label: 'Potwierdzone telefonicznie' },
    { value: 'IMPORTED', label: 'Z importu danych' },
];

// Mirrors `CourseOfferScopeItem` and must keep the same order as
// `COURSE_OFFER_SCOPE_ITEMS`, because the form index pairs a row with its hidden
// `item` input.
const SCOPE_FIELDS = [
    { item: 'INTERNAL_EXAM', label: 'Egzamin wewnętrzny' },
    { item: 'LEARNING_MATERIALS', label: 'Materiały do nauki' },
    { item: 'MEDICAL_EXAM', label: 'Badanie lekarskie' },
    { item: 'STATE_EXAM_FEE', label: 'Opłata za egzamin państwowy' },
    { item: 'WORD_ROUTES', label: 'Jazdy po trasach egzaminacyjnych' },
    { item: 'CAR_PICKUP', label: 'Podstawianie auta pod wskazany adres' },
] as const;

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

                    {SCOPE_FIELDS.map(({ item, label }, index) => (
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
                    ))}
                </fieldset>
            </div>
        </CourseOfferSectionForm>
    );
};
