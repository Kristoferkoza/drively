'use client';

import { useEffect, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { ConfirmActionButton } from '@/components/ConfirmActionButton';
import {
    CheckboxFormField,
    InputFormField,
    SingleSelectFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import { COURSE_VARIANT_TYPE_OPTIONS } from '@/lib/course-variants';

import {
    deleteCourseOfferVariant,
    saveCourseOfferVariant,
} from '../lib/actions';
import {
    courseOfferVariantFormSchema,
    type CourseOfferVariantFormInput,
} from '../lib/schemas';

interface CourseOfferVariantFormProps {
    defaultFormValues: CourseOfferVariantFormInput;
    canEdit: boolean;
    // The variant's own, rendered from the page: the form keeps its values after a save.
    updatedAt?: string;
    /** A new variant's form closes once the variant exists as a row of its own. */
    onSaved?: () => void;
    onCancel?: () => void;
}

export const CourseOfferVariantForm = ({
    defaultFormValues,
    canEdit,
    updatedAt,
    onSaved,
    onCancel,
}: CourseOfferVariantFormProps) => {
    const router = useRouter();
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: saveCourseOfferVariant,
            schema: courseOfferVariantFormSchema,
            defaultFormValues,
        });
    const [deleting, startDelete] = useTransition();
    const { schoolSlug, offerUuid, uuid: variantUuid } = defaultFormValues;

    useFormStateToast(state);
    useEffect(() => {
        if (state.success) onSaved?.();
    }, [state, onSaved]);

    const removeVariant = (uuid: string) =>
        startDelete(async () => {
            const result = await deleteCourseOfferVariant(
                schoolSlug,
                offerUuid,
                uuid,
            );
            if (!result.success) {
                toast.error(
                    result.message ?? 'Nie udało się usunąć wariantu kursu.',
                );
                return;
            }
            if (result.message) toast.success(result.message);
            router.refresh();
        });

    return (
        <Form {...form}>
            <form
                method="post"
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-3"
                noValidate
            >
                {updatedAt ? (
                    <input
                        type="hidden"
                        name="expectedUpdatedAt"
                        value={updatedAt}
                    />
                ) : null}
                <fieldset
                    disabled={!canEdit || pending || deleting}
                    className="space-y-3"
                >
                    <div className="grid gap-3 sm:grid-cols-[1fr_1fr_120px]">
                        <SingleSelectFormField
                            control={form.control}
                            name="variantType"
                            label="Tryb kursu"
                            options={COURSE_VARIANT_TYPE_OPTIONS}
                            showClearOption={false}
                        />
                        <InputFormField
                            control={form.control}
                            name="name"
                            label="Nazwa wariantu"
                            placeholder="np. Kurs B ekspresowy"
                        />
                        <InputFormField
                            control={form.control}
                            name="price"
                            label="Cena (zł)"
                            inputMode="decimal"
                        />
                    </div>

                    <InputFormField
                        control={form.control}
                        name="description"
                        label="Opis wariantu"
                        placeholder="np. jazdy 3–5 razy w tygodniu"
                    />

                    <div className="grid gap-3 sm:grid-cols-[1fr_1fr_100px]">
                        <InputFormField
                            control={form.control}
                            name="theoryHours"
                            label="Teoria (godz.)"
                            type="number"
                            min={0}
                            step={1}
                        />
                        <InputFormField
                            control={form.control}
                            name="practiceHours"
                            label="Praktyka (godz.)"
                            type="number"
                            min={0}
                            step={1}
                        />
                        <InputFormField
                            control={form.control}
                            name="sortOrder"
                            label="Kolejność"
                            type="number"
                            min={0}
                            step={1}
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                        <CheckboxFormField
                            control={form.control}
                            name="isDefault"
                            label="Domyślny"
                            checkboxClassName="mt-0"
                            contentClassName="space-y-0"
                        />
                        <CheckboxFormField
                            control={form.control}
                            name="acceptsEnrollments"
                            label="Przyjmuje zapisy"
                            checkboxClassName="mt-0"
                            contentClassName="space-y-0"
                        />
                        <CheckboxFormField
                            control={form.control}
                            name="isActive"
                            label="Aktywny"
                            checkboxClassName="mt-0"
                            contentClassName="space-y-0"
                        />
                    </div>
                </fieldset>

                {canEdit && (
                    <div className="flex flex-wrap justify-end gap-2">
                        {variantUuid ? (
                            <ConfirmActionButton
                                title="Usunąć ten wariant?"
                                description="Wariant zniknie z oferty i z cennika. Kursanci już zapisani na ten wariant zostają na kursie, ale bez przypisanego wariantu. Pozostałe warianty się nie zmienią."
                                confirmLabel="Usuń wariant"
                                variant="destructive"
                                icon={Trash2}
                                pending={deleting}
                                onConfirm={() => removeVariant(variantUuid)}
                            />
                        ) : (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={onCancel}
                            >
                                Anuluj
                            </Button>
                        )}
                        <Button
                            type="submit"
                            size="sm"
                            icon={Save}
                            loading={pending}
                        >
                            {variantUuid ? 'Zapisz wariant' : 'Dodaj wariant'}
                        </Button>
                    </div>
                )}
            </form>
        </Form>
    );
};
