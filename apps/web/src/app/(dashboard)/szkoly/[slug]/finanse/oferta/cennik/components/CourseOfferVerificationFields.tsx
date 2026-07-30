import type { UseFormReturn } from 'react-hook-form';

import {
    CheckboxFormField,
    DatePickerFormField,
    InputFormField,
    SingleSelectFormField,
} from '@/components/form-fields';

import type { CourseOfferFormData, CourseOfferFormInput } from '../lib/schemas';

type CourseOfferForm = UseFormReturn<
    CourseOfferFormInput,
    unknown,
    CourseOfferFormData
>;

const PRICE_SOURCE_OPTIONS = [
    { value: 'SCHOOL_PANEL', label: 'Podane w panelu' },
    { value: 'PRICE_LIST', label: 'Z cennika szkoły' },
    { value: 'PHONE_CONFIRMED', label: 'Potwierdzone telefonicznie' },
    { value: 'IMPORTED', label: 'Z importu danych' },
];

/**
 * The closed set, with each label next to its key.
 *
 * Mirrors `CourseOfferScopeItem` on the backend and must stay in the same order
 * as `COURSE_OFFER_SCOPE_ITEMS`, because the form index is what pairs a row with
 * its hidden `item` input. Polish copy lives on this side, the same way the
 * lesson-status labels do.
 */
const SCOPE_FIELDS = [
    { item: 'INTERNAL_EXAM', label: 'Egzamin wewnętrzny' },
    { item: 'LEARNING_MATERIALS', label: 'Materiały do nauki' },
    { item: 'MEDICAL_EXAM', label: 'Badanie lekarskie' },
    { item: 'STATE_EXAM_FEE', label: 'Opłata za egzamin państwowy' },
    { item: 'WORD_ROUTES', label: 'Jazdy po trasach egzaminacyjnych' },
    { item: 'CAR_PICKUP', label: 'Podstawianie auta pod wskazany adres' },
] as const;

interface CourseOfferVerificationFieldsProps {
    form: CourseOfferForm;
}

/**
 * What the price came from, when the next course starts, and what it covers.
 *
 * Each scope item has **two** switches on purpose: whether the school answered
 * at all, and what the answer is. An unanswered question is not a "no" — the
 * comparison is forbidden from treating an empty field as equivalent to a
 * declined one, so silence has to be expressible.
 */
export const CourseOfferVerificationFields = ({
    form,
}: CourseOfferVerificationFieldsProps) => (
    <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
            <SingleSelectFormField
                control={form.control}
                name="priceSource"
                label="Skąd pochodzi cena"
                options={PRICE_SOURCE_OPTIONS}
                description="Porównywarka pokazuje tylko oferty, które mają podane źródło ceny."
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
            <legend className="text-sm font-bold">Co zawiera cena</legend>
            <p className="text-muted-foreground text-sm">
                Zaznacz „Odpowiadam" tylko przy pozycjach, o których wiesz.
                Pozycja bez odpowiedzi nie jest liczona jako wykluczona.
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
);
