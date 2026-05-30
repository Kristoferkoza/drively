'use client';

import { useActionState, useEffect } from 'react';

import { Save } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

import { WEEKDAYS, type WeeklyAvailability } from '@/lib/time';
import { getDayLabel } from '@/lib/time/utils';
import type { FormState } from '@/types/formState';
import { safeGet } from '@/utils/safeGet';

const INITIAL_STATE: FormState = { success: false };

type AvailabilityAction = (
    state: FormState,
    formData: FormData,
) => Promise<FormState>;

interface AvailabilityWeeklyEditorProps {
    schoolUuid: string;
    title: string;
    description: string;
    availability: WeeklyAvailability;
    action: AvailabilityAction;
}

export const AvailabilityWeeklyEditor = ({
    schoolUuid,
    title,
    description,
    availability,
    action,
}: AvailabilityWeeklyEditorProps) => {
    const [state, formAction, pending] = useActionState(action, INITIAL_STATE);

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
        } else {
            toast.error(state.message);
        }
    }, [state.message, state.success]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <p className="text-muted-foreground text-sm">{description}</p>
            </CardHeader>
            <CardContent>
                <form action={formAction} className="space-y-4">
                    <input type="hidden" name="schoolUuid" value={schoolUuid} />

                    <div className="space-y-3">
                        {WEEKDAYS.map((day) => {
                            const dayAvailability = safeGet(availability, day);
                            const firstRange = dayAvailability?.ranges[0];

                            return (
                                <div
                                    key={day}
                                    className="grid gap-3 rounded-xl border p-3 sm:grid-cols-[minmax(0,1fr)_9rem_9rem] sm:items-end"
                                >
                                    <div className="flex items-center gap-3">
                                        <input
                                            id={`${day}.enabled`}
                                            name={`${day}.enabled`}
                                            type="checkbox"
                                            defaultChecked={
                                                dayAvailability?.enabled ??
                                                false
                                            }
                                            className="border-input size-4 rounded"
                                        />
                                        <Label
                                            htmlFor={`${day}.enabled`}
                                            className="cursor-pointer capitalize"
                                        >
                                            {getDayLabel(day)}
                                        </Label>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor={`${day}.from`}>
                                            Od
                                        </Label>
                                        <Input
                                            id={`${day}.from`}
                                            name={`${day}.from`}
                                            type="time"
                                            defaultValue={
                                                firstRange?.from ?? '08:00'
                                            }
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor={`${day}.to`}>Do</Label>
                                        <Input
                                            id={`${day}.to`}
                                            name={`${day}.to`}
                                            type="time"
                                            defaultValue={
                                                firstRange?.to ?? '16:00'
                                            }
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="flex justify-end">
                        <Button type="submit" disabled={pending}>
                            {pending ? (
                                <Spinner />
                            ) : (
                                <Save className="size-4" aria-hidden="true" />
                            )}
                            Zapisz dostępność
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
};
