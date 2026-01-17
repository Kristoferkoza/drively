'use client';

import { useState } from 'react';

import type { RegisterFormValues } from '../lib/schemas';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { CheckCircle2, Plus, X } from 'lucide-react';

interface SchoolCodesPickerProps {
    value: RegisterFormValues['schoolCodes'];
    error?: string;
    onAdd: (code: string) => Promise<void>;
    onRemove: (code: string) => void;
    pending: boolean;
}

export const SchoolCodesPicker = ({
    value,
    error,
    onAdd,
    onRemove,
    pending,
}: SchoolCodesPickerProps) => {
    const [input, setInput] = useState('');

    const canAdd = input.length === 10 && !pending;

    return (
        <section className="space-y-3" aria-label="Szkoły jazdy instruktora">
            <Label>Szkoły jazdy</Label>
            <p className="text-muted-foreground text-sm">
                Możesz pracować w wielu szkołach. Dodaj kody otrzymane od
                właścicieli szkół.
            </p>

            <div className="flex gap-2">
                <Input
                    placeholder="Kod szkoły (10 znaków)"
                    value={input}
                    onChange={(e) =>
                        setInput(e.target.value.toUpperCase().slice(0, 10))
                    }
                    maxLength={10}
                    inputMode="text"
                    aria-label="Kod szkoły jazdy"
                />
                <Button
                    type="button"
                    onClick={() => onAdd(input)}
                    disabled={!canAdd}
                >
                    {pending ? (
                        <Spinner />
                    ) : (
                        <Plus className="size-4" aria-hidden="true" />
                    )}
                </Button>
            </div>

            {error && <p className="text-destructive text-xs">{error}</p>}

            {value.length > 0 && (
                <div className="mt-3 space-y-2">
                    {value.map((school) => (
                        <div
                            key={school.code}
                            className="bg-muted/50 flex items-center justify-between rounded-xl p-3"
                        >
                            <div className="flex items-center gap-3">
                                <CheckCircle2
                                    className="size-5 text-green-600"
                                    aria-hidden="true"
                                />
                                <div>
                                    <p className="text-sm font-bold">
                                        {school.name}
                                    </p>
                                    <p className="text-muted-foreground text-xs">
                                        Kod: {school.code}
                                    </p>
                                </div>
                            </div>

                            <Button
                                type="button"
                                variant="ghost"
                                size="circle"
                                onClick={() => onRemove(school.code)}
                                aria-label={`Usuń szkołę ${school.name}`}
                            >
                                <X className="size-4" aria-hidden="true" />
                            </Button>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
};
