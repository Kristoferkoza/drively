'use client';

import { useMemo, useState } from 'react';

import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { RecordRow } from '@/components/RecordRow';
import { EntityFormDialog } from '@/components/entity';
import { InputFormField, MultiSelectFormField } from '@/components/form-fields';

import { useDialogForm } from '@/hooks/use-dialog-form';
import type { LicenseCategory } from '@/lib/category';

import { updateStaffTeaching } from '../lib/actions/teaching';
import { staffTeachingFormSchema } from '../lib/schemas';

interface StaffTeachingCardProps {
    schoolSlug: string;
    staffUuid: string;
    categories: string[];
    instructorRecordNumber: string;
    categoryOptions: LicenseCategory[];
    canEdit: boolean;
    updatedAt: Date;
}

// Scheduling offers an instructor only for categories listed here, and a lesson
// card cannot be completed without the record number.
export const StaffTeachingCard = ({
    schoolSlug,
    staffUuid,
    categories,
    instructorRecordNumber,
    categoryOptions,
    canEdit,
    updatedAt,
}: StaffTeachingCardProps) => {
    const [open, setOpen] = useState(false);
    const defaultFormValues = useMemo(
        () => ({
            schoolSlug,
            staffUuid,
            categories,
            instructorRecordNumber,
            expectedUpdatedAt: updatedAt.toISOString(),
        }),
        [schoolSlug, staffUuid, categories, instructorRecordNumber, updatedAt],
    );
    const formState = useDialogForm({
        action: updateStaffTeaching,
        schema: staffTeachingFormSchema,
        defaultFormValues,
        open,
        setOpen,
    });

    return (
        <DetailSectionCard
            header={
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <DetailSectionTitle>
                        Kategorie i numer ewidencyjny
                    </DetailSectionTitle>
                    {canEdit && (
                        <EntityFormDialog
                            isEditing
                            title="Kategorie i numer ewidencyjny"
                            description="Kategorie, których ten instruktor uczy, i jego numer ewidencyjny. Planowanie jazd i przypisanie kursanta pokazują instruktora tylko dla tych kategorii."
                            submitLabel="Zapisz"
                            formState={formState}
                        >
                            <MultiSelectFormField
                                control={formState.form.control}
                                name="categories"
                                label="Kategorie prawa jazdy"
                                placeholder="Wybierz kategorie"
                                options={categoryOptions.map((category) => ({
                                    value: category.code,
                                    label: `${category.code} · ${category.description}`,
                                }))}
                                maxItemsDisplayed={4}
                            />
                            <InputFormField
                                control={formState.form.control}
                                name="instructorRecordNumber"
                                label="Numer ewidencyjny instruktora"
                                placeholder="Numer z ewidencji instruktorów"
                            />
                        </EntityFormDialog>
                    )}
                </div>
            }
        >
            <RecordRow>
                <span className="text-muted-foreground">Kategorie</span>
                <span>
                    {categories.length > 0 ? categories.join(', ') : 'Brak'}
                </span>
            </RecordRow>
            <RecordRow>
                <span className="text-muted-foreground">Numer ewidencyjny</span>
                <span>{instructorRecordNumber || 'Brak'}</span>
            </RecordRow>
        </DetailSectionCard>
    );
};
