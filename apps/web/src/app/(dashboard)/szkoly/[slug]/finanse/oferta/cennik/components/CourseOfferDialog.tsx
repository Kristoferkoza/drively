'use client';

import { useMemo, useState } from 'react';

import { Edit, Plus } from 'lucide-react';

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

import { useCloseDialogOnSuccess } from '@/hooks/useCloseDialogOnSuccess';
import { useDialogFormReset } from '@/hooks/useDialogFormReset';
import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import type { LicenseCategory } from '@/lib/category';

import { createCourseOffer, updateCourseOffer } from '../lib/actions';
import { courseOfferFormSchema, type CourseOffer } from '../lib/schemas';
import { CourseOfferBaseFields } from './CourseOfferBaseFields';
import { CourseOfferFlagsFields } from './CourseOfferFlagsFields';
import { CourseOfferVariantsFields } from './CourseOfferVariantsFields';
import { CourseOfferVerificationFields } from './CourseOfferVerificationFields';
import { getCourseOfferDefaultFormValues } from './course-offer-defaults';

interface CourseOfferDialogProps {
    schoolSlug: string;
    offer?: CourseOffer;
    triggerLabel?: string;
    categories: LicenseCategory[];
}

export const CourseOfferDialog = ({
    schoolSlug,
    offer,
    triggerLabel,
    categories,
}: CourseOfferDialogProps) => {
    const [open, setOpen] = useState(false);

    const defaultFormValues = useMemo(
        () => getCourseOfferDefaultFormValues(schoolSlug, offer),
        [offer, schoolSlug],
    );

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: offer ? updateCourseOffer : createCourseOffer,
            schema: courseOfferFormSchema,
            defaultFormValues,
        });

    const TriggerIcon = offer ? Edit : Plus;

    const closeDialogOnSuccess = useCloseDialogOnSuccess({ setOpen });

    useDialogFormReset({ form, open, values: defaultFormValues });

    useFormStateToast(state, {
        onSuccess: closeDialogOnSuccess,
    });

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
                        warianty widoczne w publicznej wyszukiwarce. Dodatki do
                        kursu skonfigurujesz w katalogu usług szkoły.
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form
                        method="post"
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-6"
                        noValidate
                    >
                        <CourseOfferBaseFields
                            form={form}
                            categories={categories}
                            isEditing={Boolean(offer)}
                            takenSeats={offer?.takenSeats}
                        />
                        <CourseOfferFlagsFields form={form} />
                        <CourseOfferVerificationFields form={form} />
                        <CourseOfferVariantsFields form={form} />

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
