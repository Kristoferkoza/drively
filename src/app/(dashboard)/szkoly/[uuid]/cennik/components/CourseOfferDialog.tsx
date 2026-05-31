'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Edit, Plus, Trash2 } from 'lucide-react';
import { useFieldArray } from 'react-hook-form';
import { toast } from 'sonner';

import { FormSection } from '@/components/form-controls';
import {
    CheckboxFormField,
    InputFormField,
    SingleSelectFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import type { LicenseCategory } from '@/lib/category';

import { createCourseOffer, updateCourseOffer } from '../lib/actions';
import {
    courseOfferFormSchema,
    type CourseOffer,
    type CourseOfferFormExtra,
    type CourseOfferFormInput,
} from '../lib/schemas';

interface CourseOfferDialogProps {
    schoolUuid: string;
    offer?: CourseOffer;
    triggerLabel?: string;
    categories: LicenseCategory[];
}

const toFormExtra = (
    extra?: CourseOffer['extras'][number],
): CourseOfferFormExtra => ({
    uuid: extra?.uuid,
    name: extra?.name ?? '',
    description: extra?.description ?? '',
    price: extra?.price ?? 0,
    isActive: extra?.isActive ?? true,
});

const getDefaultFormValues = (
    schoolUuid: string,
    offer?: CourseOffer,
): CourseOfferFormInput => ({
    schoolUuid,
    offerUuid: offer?.uuid,
    category: offer?.category ?? 'B',
    name: offer?.name ?? '',
    basePrice: offer?.basePrice ?? 0,
    theoryHours: offer?.theoryHours ?? 30,
    practiceHours: offer?.practiceHours ?? 30,
    installmentsAvailable: offer?.installmentsAvailable ?? true,
    acceptsEnrollments: offer?.acceptsEnrollments ?? true,
    isActive: offer?.isActive ?? true,
    extras: offer?.extras.length ? offer.extras.map(toFormExtra) : [],
});

export const CourseOfferDialog = ({
    schoolUuid,
    offer,
    triggerLabel,
    categories,
}: CourseOfferDialogProps) => {
    const router = useRouter();
    const [open, setOpen] = useState(false);

    const defaultFormValues = useMemo(
        () => getDefaultFormValues(schoolUuid, offer),
        [offer, schoolUuid],
    );

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: offer ? updateCourseOffer : createCourseOffer,
            schema: courseOfferFormSchema,
            defaultFormValues,
        });

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: 'extras',
    });

    const TriggerIcon = offer ? Edit : Plus;

    useEffect(() => {
        form.reset(defaultFormValues);
    }, [defaultFormValues, form]);

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
            setOpen(false);
            router.refresh();
        } else {
            toast.error(state.message);
        }
    }, [router, state.message, state.success]);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant={offer ? 'outline' : 'default'}>
                    <TriggerIcon
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                    {triggerLabel ?? (offer ? 'Edytuj' : 'Nowa oferta')}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>
                        {offer ? 'Edytuj ofertę kursu' : 'Dodaj ofertę kursu'}
                    </DialogTitle>
                    <DialogDescription>
                        Uzupełnij kategorię, cenę bazową, liczbę godzin oraz
                        dodatki widoczne w publicznej wyszukiwarce.
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-6"
                        noValidate
                    >
                        <input type="hidden" {...form.register('schoolUuid')} />
                        {offer ? (
                            <input
                                type="hidden"
                                {...form.register('offerUuid')}
                            />
                        ) : null}

                        <div className="grid gap-4 sm:grid-cols-2">
                            <SingleSelectFormField
                                control={form.control}
                                name="category"
                                label="Kategoria"
                                options={categories.map((category) => ({
                                    value: category.code,
                                    label: `${category.code} · ${category.description}`,
                                }))}
                                showClearOption={false}
                            />

                            <InputFormField
                                control={form.control}
                                name="name"
                                label="Nazwa oferty"
                                placeholder="np. Kurs podstawowy kat. B"
                            />

                            <InputFormField
                                control={form.control}
                                name="basePrice"
                                label="Cena bazowa"
                                type="number"
                                min={0}
                                step={1}
                            />

                            <div className="grid grid-cols-2 gap-3">
                                <InputFormField
                                    control={form.control}
                                    name="theoryHours"
                                    label="Teoria"
                                    type="number"
                                    min={0}
                                    step={1}
                                />
                                <InputFormField
                                    control={form.control}
                                    name="practiceHours"
                                    label="Praktyka"
                                    type="number"
                                    min={0}
                                    step={1}
                                />
                            </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-3">
                            <CheckboxFormField
                                control={form.control}
                                name="installmentsAvailable"
                                label="Raty dostępne"
                                className="items-center p-3"
                                checkboxClassName="mt-0"
                                contentClassName="space-y-0"
                            />
                            <CheckboxFormField
                                control={form.control}
                                name="acceptsEnrollments"
                                label="Przyjmuje zapisy"
                                className="items-center p-3"
                                checkboxClassName="mt-0"
                                contentClassName="space-y-0"
                            />
                            <CheckboxFormField
                                control={form.control}
                                name="isActive"
                                label="Oferta aktywna"
                                className="items-center p-3"
                                checkboxClassName="mt-0"
                                contentClassName="space-y-0"
                            />
                        </div>

                        <FormSection
                            title="Dodatki kursu"
                            description="Dodaj jazdy dodatkowe, materiały lub pakiety rozszerzone."
                            headerAction={
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => append(toFormExtra())}
                                >
                                    <Plus
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    Dodatek
                                </Button>
                            }
                        >
                            {fields.length === 0 ? (
                                <div className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm">
                                    Brak dodatków w tej ofercie.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {fields.map((field, index) => (
                                        <div
                                            key={field.id}
                                            className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_120px_100px_auto]"
                                        >
                                            <input
                                                type="hidden"
                                                {...form.register(
                                                    `extras.${index}.uuid`,
                                                )}
                                            />
                                            <InputFormField
                                                control={form.control}
                                                name={`extras.${index}.name`}
                                                label="Nazwa dodatku"
                                                showLabel={false}
                                                placeholder="Nazwa dodatku"
                                            />
                                            <InputFormField
                                                control={form.control}
                                                name={`extras.${index}.description`}
                                                label="Opis dodatku"
                                                showLabel={false}
                                                placeholder="Opis"
                                            />
                                            <InputFormField
                                                control={form.control}
                                                name={`extras.${index}.price`}
                                                label="Cena dodatku"
                                                showLabel={false}
                                                type="number"
                                                min={0}
                                                step={1}
                                                placeholder="Cena"
                                            />
                                            <CheckboxFormField
                                                control={form.control}
                                                name={`extras.${index}.isActive`}
                                                label="Aktywny"
                                                className="items-center border-0 p-0 shadow-none"
                                                checkboxClassName="mt-0"
                                                contentClassName="space-y-0"
                                            />
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="xs"
                                                aria-label="Usuń dodatek"
                                                onClick={() => remove(index)}
                                            >
                                                <Trash2
                                                    className="size-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </FormSection>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="ghost"
                                disabled={pending}
                                onClick={() => setOpen(false)}
                            >
                                Anuluj
                            </Button>
                            <Button type="submit" disabled={pending}>
                                {offer ? 'Zapisz zmiany' : 'Dodaj ofertę'}
                                {pending && <Spinner />}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
