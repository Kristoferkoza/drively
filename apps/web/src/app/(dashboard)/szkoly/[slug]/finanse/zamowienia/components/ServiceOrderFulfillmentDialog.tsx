'use client';

import { useMemo, useState } from 'react';

import { Edit3 } from 'lucide-react';

import { EntityFormDialog } from '@/components/entity';
import {
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import { useDialogForm } from '@/hooks/use-dialog-form';
import { serviceOrderFulfillmentStatusOptions } from '@/lib/school-services/service-orders';

import { updateSchoolServiceOrderFulfillment } from '../lib/actions';
import {
    schoolServiceOrderFulfillmentFormSchema,
    type SchoolServiceOrder,
} from '../lib/schemas';

interface ServiceOrderFulfillmentDialogProps {
    schoolSlug: string;
    order: SchoolServiceOrder;
}

export const ServiceOrderFulfillmentDialog = ({
    schoolSlug,
    order,
}: ServiceOrderFulfillmentDialogProps) => {
    const [open, setOpen] = useState(false);
    const defaultFormValues = useMemo(
        () => ({
            schoolSlug,
            orderUuid: order.uuid,
            fulfillmentStatus: order.fulfillmentStatus,
            fulfillmentNote: order.fulfillmentNote,
        }),
        [
            order.fulfillmentNote,
            order.fulfillmentStatus,
            order.uuid,
            schoolSlug,
        ],
    );

    const { form, formRef, handleSubmit, pending } = useDialogForm({
        action: updateSchoolServiceOrderFulfillment,
        schema: schoolServiceOrderFulfillmentFormSchema,
        defaultFormValues,
        open,
        setOpen,
    });

    return (
        <EntityFormDialog
            trigger={
                <Button
                    size="sm"
                    variant="outline"
                    icon={Edit3}
                    disabled={order.status !== 'PAID'}
                >
                    Zmień status
                </Button>
            }
            title="Realizacja zamówienia"
            description={`${order.serviceName} dla ${order.customerName}. Status płatności pozostaje niezależny od statusu realizacji.`}
            submitLabel="Zapisz status"
            contentClassName="sm:max-w-xl"
            open={open}
            setOpen={setOpen}
            pending={pending}
            form={form}
            formRef={formRef}
            handleSubmit={handleSubmit}
        >
            <input type="hidden" {...form.register('schoolSlug')} />
            <input type="hidden" {...form.register('orderUuid')} />
            <SingleSelectFormField
                control={form.control}
                name="fulfillmentStatus"
                label="Status realizacji"
                options={serviceOrderFulfillmentStatusOptions}
                showClearOption={false}
            />
            <TextareaFormField
                control={form.control}
                name="fulfillmentNote"
                label="Notatka realizacji"
                maxLength={1000}
                placeholder="Dodaj krótką informację dla zespołu szkoły, np. termin badania albo sposób odbioru materiałów."
            />
        </EntityFormDialog>
    );
};
