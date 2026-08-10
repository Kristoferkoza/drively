'use client';

import { useMemo, useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

import { Edit3 } from 'lucide-react';
import { toast } from 'sonner';

import { SingleSelect } from '@/components/select';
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
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import { updateSchoolServiceOrderFulfillment } from '../lib/actions';
import { schoolServiceOrderFulfillmentStatusOptions } from '../lib/constants';
import type {
    SchoolServiceOrder,
    SchoolServiceOrderFulfillmentStatus,
} from '../lib/schemas';

interface ServiceOrderFulfillmentDialogProps {
    schoolSlug: string;
    order: SchoolServiceOrder;
}

export const ServiceOrderFulfillmentDialog = ({
    schoolSlug,
    order,
}: ServiceOrderFulfillmentDialogProps) => {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [pending, startTransition] = useTransition();
    const [fulfillmentStatus, setFulfillmentStatus] =
        useState<SchoolServiceOrderFulfillmentStatus>(order.fulfillmentStatus);
    const [fulfillmentNote, setFulfillmentNote] = useState(
        order.fulfillmentNote,
    );

    const dialogDescription = useMemo(
        () =>
            `${order.serviceName} dla ${order.customerName}. Status płatności pozostaje niezależny od statusu realizacji.`,
        [order.customerName, order.serviceName],
    );

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        startTransition(async () => {
            const result = await updateSchoolServiceOrderFulfillment({
                schoolSlug,
                orderUuid: order.uuid,
                fulfillmentStatus,
                fulfillmentNote,
            });

            if (result.success) {
                toast.success(
                    result.message ??
                        'Status realizacji został zaktualizowany.',
                );
                setOpen(false);
                router.refresh();
                return;
            }

            toast.error(
                result.message ?? 'Nie udało się zaktualizować realizacji.',
            );
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    size="sm"
                    variant="outline"
                    icon={Edit3}
                    disabled={order.status !== 'PAID'}
                >
                    Zmień status
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Realizacja zamówienia</DialogTitle>
                    <DialogDescription>{dialogDescription}</DialogDescription>
                </DialogHeader>

                <form
                    method="post"
                    className="space-y-4"
                    onSubmit={handleSubmit}
                >
                    <SingleSelect
                        label="Status realizacji"
                        options={schoolServiceOrderFulfillmentStatusOptions}
                        value={fulfillmentStatus}
                        onValueChange={(value: string) => {
                            setFulfillmentStatus(
                                value as SchoolServiceOrderFulfillmentStatus,
                            );
                        }}
                        showClearOption={false}
                        required
                    />

                    <div className="space-y-2">
                        <Label htmlFor={`fulfillment-note-${order.uuid}`}>
                            Notatka realizacji
                        </Label>
                        <Textarea
                            id={`fulfillment-note-${order.uuid}`}
                            value={fulfillmentNote}
                            onChange={(event) =>
                                setFulfillmentNote(event.target.value)
                            }
                            maxLength={1000}
                            placeholder="Dodaj krótką informację dla zespołu szkoły, np. termin badania albo sposób odbioru materiałów."
                        />
                    </div>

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
                            Zapisz status
                            {pending && <Spinner />}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
