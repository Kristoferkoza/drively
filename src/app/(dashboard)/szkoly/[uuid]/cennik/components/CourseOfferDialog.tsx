'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Edit, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import type { LicenseCategory } from '@/lib/category';
import type { FormState } from '@/types/formState';

import { createCourseOffer, updateCourseOffer } from '../lib/actions';
import type { CourseOffer, CourseOfferFormExtra } from '../lib/schemas';

const INITIAL_STATE: FormState = { success: false };

interface CourseOfferDialogProps {
    schoolUuid: string;
    offer?: CourseOffer;
    triggerLabel?: string;
    categories: LicenseCategory[];
}

const toFormExtra = (extra?: CourseOffer['extras'][number]): CourseOfferFormExtra => ({
    uuid: extra?.uuid,
    name: extra?.name ?? '',
    description: extra?.description ?? '',
    price: extra?.price ?? 0,
    isActive: extra?.isActive ?? true,
});

export const CourseOfferDialog = ({
    schoolUuid,
    offer,
    triggerLabel,
    categories,
}: CourseOfferDialogProps) => {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [extras, setExtras] = useState<CourseOfferFormExtra[]>(() =>
        offer?.extras.length ? offer.extras.map(toFormExtra) : [],
    );
    const [state, formAction, pending] = useActionState(
        offer ? updateCourseOffer : createCourseOffer,
        INITIAL_STATE,
    );

    const extrasJson = useMemo(() => JSON.stringify(extras), [extras]);
    const TriggerIcon = offer ? Edit : Plus;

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

    const updateExtra = (
        index: number,
        patch: Partial<CourseOfferFormExtra>,
    ) => {
        setExtras((current) =>
            current.map((extra, i) => (i === index ? { ...extra, ...patch } : extra)),
        );
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant={offer ? 'outline' : 'default'}>
                    <TriggerIcon className="size-4 shrink-0" aria-hidden="true" />
                    {triggerLabel ?? (offer ? 'Edytuj' : 'Nowa oferta')}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>
                        {offer ? 'Edytuj ofertę kursu' : 'Dodaj ofertę kursu'}
                    </DialogTitle>
                    <DialogDescription>
                        Uzupełnij kategorię, cenę bazową, liczbę godzin oraz dodatki
                        widoczne w publicznej wyszukiwarce.
                    </DialogDescription>
                </DialogHeader>

                <form action={formAction} className="space-y-6">
                    <input type="hidden" name="schoolUuid" value={schoolUuid} />
                    {offer && (
                        <input type="hidden" name="offerUuid" value={offer.uuid} />
                    )}
                    <input type="hidden" name="extrasJson" value={extrasJson} />

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="category">Kategoria</Label>
                            <select
                                id="category"
                                name="category"
                                defaultValue={offer?.category ?? 'B'}
                                className="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {categories.map((category) => (
                                    <option key={category.code} value={category.code}>
                                        {category.code} · {category.description}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="name">Nazwa oferty</Label>
                            <Input
                                id="name"
                                name="name"
                                defaultValue={offer?.name ?? ''}
                                placeholder="np. Kurs podstawowy kat. B"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="basePrice">Cena bazowa</Label>
                            <Input
                                id="basePrice"
                                name="basePrice"
                                type="number"
                                min={0}
                                step={1}
                                defaultValue={offer?.basePrice ?? 0}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-2">
                                <Label htmlFor="theoryHours">Teoria</Label>
                                <Input
                                    id="theoryHours"
                                    name="theoryHours"
                                    type="number"
                                    min={0}
                                    step={1}
                                    defaultValue={offer?.theoryHours ?? 30}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="practiceHours">Praktyka</Label>
                                <Input
                                    id="practiceHours"
                                    name="practiceHours"
                                    type="number"
                                    min={0}
                                    step={1}
                                    defaultValue={offer?.practiceHours ?? 30}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                        <div className="flex items-center gap-2 rounded-lg border p-3 text-sm">
                            <Checkbox
                                id="installmentsAvailable"
                                name="installmentsAvailable"
                                defaultChecked={offer?.installmentsAvailable ?? true}
                            />
                            <Label
                                htmlFor="installmentsAvailable"
                                className="cursor-pointer text-sm font-normal"
                            >
                                Raty dostępne
                            </Label>
                        </div>
                        <div className="flex items-center gap-2 rounded-lg border p-3 text-sm">
                            <Checkbox
                                id="acceptsEnrollments"
                                name="acceptsEnrollments"
                                defaultChecked={offer?.acceptsEnrollments ?? true}
                            />
                            <Label
                                htmlFor="acceptsEnrollments"
                                className="cursor-pointer text-sm font-normal"
                            >
                                Przyjmuje zapisy
                            </Label>
                        </div>
                        <div className="flex items-center gap-2 rounded-lg border p-3 text-sm">
                            <Checkbox
                                id="isActive"
                                name="isActive"
                                defaultChecked={offer?.isActive ?? true}
                            />
                            <Label
                                htmlFor="isActive"
                                className="cursor-pointer text-sm font-normal"
                            >
                                Oferta aktywna
                            </Label>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <h3 className="font-bold">Dodatki kursu</h3>
                                <p className="text-muted-foreground text-sm">
                                    Dodaj jazdy dodatkowe, materiały lub pakiety rozszerzone.
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setExtras((current) => [...current, toFormExtra()])}
                            >
                                <Plus className="size-4 shrink-0" aria-hidden="true" />
                                Dodatek
                            </Button>
                        </div>

                        {extras.length === 0 ? (
                            <div className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm">
                                Brak dodatków w tej ofercie.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {extras.map((extra, index) => (
                                    <div
                                        key={extra.uuid ?? index}
                                        className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_120px_100px_auto]"
                                    >
                                        <Input
                                            value={extra.name}
                                            placeholder="Nazwa dodatku"
                                            onChange={(event) =>
                                                updateExtra(index, {
                                                    name: event.target.value,
                                                })
                                            }
                                        />
                                        <Input
                                            value={extra.description}
                                            placeholder="Opis"
                                            onChange={(event) =>
                                                updateExtra(index, {
                                                    description: event.target.value,
                                                })
                                            }
                                        />
                                        <Input
                                            value={extra.price}
                                            type="number"
                                            min={0}
                                            step={1}
                                            placeholder="Cena"
                                            onChange={(event) =>
                                                updateExtra(index, {
                                                    price: Number(event.target.value),
                                                })
                                            }
                                        />
                                        <div className="flex items-center gap-2 text-sm">
                                            <Checkbox
                                                id={`extra-${index}-isActive`}
                                                checked={extra.isActive}
                                                onCheckedChange={(checked) =>
                                                    updateExtra(index, {
                                                        isActive: checked === true,
                                                    })
                                                }
                                            />
                                            <Label
                                                htmlFor={`extra-${index}-isActive`}
                                                className="cursor-pointer text-sm font-normal"
                                            >
                                                Aktywny
                                            </Label>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="xs"
                                            aria-label="Usuń dodatek"
                                            onClick={() =>
                                                setExtras((current) =>
                                                    current.filter((_, i) => i !== index),
                                                )
                                            }
                                        >
                                            <Trash2 className="size-4 shrink-0" aria-hidden="true" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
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
                            {offer ? 'Zapisz zmiany' : 'Dodaj ofertę'}
                            {pending && <Spinner />}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
