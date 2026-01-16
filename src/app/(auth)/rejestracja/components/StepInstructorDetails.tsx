import { useState } from 'react';

import { Check, CheckCircle2, Loader2, Plus, X } from 'lucide-react';
import { useFormContext } from 'react-hook-form';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { cn } from '@/lib/cn';

import type { RegisterFormValues } from '../lib/schemas';

const CATEGORY_OPTIONS = [
    { value: 'AM', label: 'AM' },
    { value: 'A1', label: 'A1' },
    { value: 'A2', label: 'A2' },
    { value: 'A', label: 'A' },
    { value: 'B1', label: 'B1' },
    { value: 'B', label: 'B' },
    { value: 'C1', label: 'C1' },
    { value: 'C', label: 'C' },
    { value: 'D1', label: 'D1' },
    { value: 'D', label: 'D' },
    { value: 'BE', label: 'B+E' },
    { value: 'CE', label: 'C+E' },
    { value: 'DE', label: 'D+E' },
    { value: 'T', label: 'T' },
];

// Mock walidacji kodu szkoły (u Ciebie to docelowo API)
const mockValidateSchool = async (code: string) => {
    await new Promise((r) => setTimeout(r, 500));
    const ok = Math.random() > 0.2;
    if (!ok) return null;
    return {
        code,
        name: `Auto Szkoła ${code.slice(0, 4).toUpperCase()}`,
        status: 'valid' as const,
    };
};

export const StepInstructorDetails = () => {
    const { watch, setValue, setError, clearErrors, formState } =
        useFormContext<RegisterFormValues>();

    const categories = watch('categories');
    const schoolCodes = watch('schoolCodes');

    const [schoolCodeInput, setSchoolCodeInput] = useState('');
    const [schoolCodeLoading, setSchoolCodeLoading] = useState(false);

    const categoriesError = formState.errors.categories?.message as
        | string
        | undefined;
    const schoolsError = formState.errors.schoolCodes?.message as
        | string
        | undefined;

    const toggleCategory = (value: string) => {
        const next = categories.includes(value)
            ? categories.filter((c) => c !== value)
            : [...categories, value];

        setValue('categories', next, { shouldValidate: true });
    };

    const addSchoolCode = async () => {
        const code = schoolCodeInput.trim().toUpperCase();

        if (code.length !== 10) {
            setError('schoolCodes', {
                type: 'manual',
                message: 'Kod szkoły musi mieć dokładnie 10 znaków',
            });
            return;
        }

        if (schoolCodes.some((s) => s.code === code)) {
            setError('schoolCodes', {
                type: 'manual',
                message: 'Ta szkoła została już dodana',
            });
            return;
        }

        setSchoolCodeLoading(true);
        clearErrors('schoolCodes');

        const school = await mockValidateSchool(code);
        setSchoolCodeLoading(false);

        if (!school) {
            setError('schoolCodes', {
                type: 'manual',
                message: 'Nie znaleziono szkoły o podanym kodzie',
            });
            return;
        }

        setValue('schoolCodes', [...schoolCodes, school], {
            shouldValidate: true,
        });
        setSchoolCodeInput('');
    };

    const removeSchoolCode = (code: string) => {
        setValue(
            'schoolCodes',
            schoolCodes.filter((s) => s.code !== code),
            { shouldValidate: true },
        );
    };

    return (
        <div className="space-y-6">
            <div className="text-center">
                <h1 className="text-foreground mb-2 text-2xl font-bold">
                    Szczegóły instruktora
                </h1>
                <p className="text-muted-foreground">
                    Podaj swoje kwalifikacje i szkoły
                </p>
            </div>

            {/* Categories */}
            <div className="space-y-3">
                <Label>Kategorie prawa jazdy, które prowadzisz</Label>

                <div className="flex flex-wrap gap-2">
                    {CATEGORY_OPTIONS.map((cat) => {
                        const active = categories.includes(cat.value);

                        return (
                            <button
                                key={cat.value}
                                type="button"
                                onClick={() => toggleCategory(cat.value)}
                                aria-pressed={active}
                            >
                                <Badge
                                    variant={active ? 'success' : 'default'}
                                    className={cn(
                                        'px-3 py-1.5 text-sm transition-colors',
                                        active
                                            ? 'bg-primary hover:bg-primary/90'
                                            : 'hover:bg-primary/10 hover:border-primary',
                                    )}
                                >
                                    {cat.label}
                                    {active && (
                                        <Check
                                            className="ml-1 size-3"
                                            aria-hidden="true"
                                        />
                                    )}
                                </Badge>
                            </button>
                        );
                    })}
                </div>

                {categoriesError && (
                    <p className="text-destructive text-xs">
                        {categoriesError}
                    </p>
                )}
            </div>

            {/* School codes */}
            <div className="space-y-3">
                <Label>Szkoły jazdy</Label>
                <p className="text-muted-foreground text-sm">
                    Możesz pracować w wielu szkołach. Dodaj kody otrzymane od
                    właścicieli szkół.
                </p>

                <div className="flex gap-2">
                    <Input
                        placeholder="Kod szkoły (10 znaków)"
                        value={schoolCodeInput}
                        onChange={(e) => {
                            setSchoolCodeInput(
                                e.target.value.toUpperCase().slice(0, 10),
                            );
                            clearErrors('schoolCodes');
                        }}
                        className="h-11 flex-1 rounded-xl"
                        maxLength={10}
                    />
                    <Button
                        type="button"
                        onClick={addSchoolCode}
                        disabled={
                            schoolCodeInput.length !== 10 || schoolCodeLoading
                        }
                        className="h-11 rounded-xl px-4"
                    >
                        {schoolCodeLoading ? (
                            <Loader2
                                className="size-4 animate-spin"
                                aria-hidden="true"
                            />
                        ) : (
                            <Plus className="size-4" aria-hidden="true" />
                        )}
                    </Button>
                </div>

                {schoolsError && (
                    <p className="text-destructive text-xs">{schoolsError}</p>
                )}

                {schoolCodes.length > 0 && (
                    <div className="mt-3 space-y-2">
                        {schoolCodes.map((school) => (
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
                                        <p className="text-sm font-medium">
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
                                    onClick={() =>
                                        removeSchoolCode(school.code)
                                    }
                                    aria-label={`Usuń szkołę ${school.name}`}
                                >
                                    <X className="size-4" aria-hidden="true" />
                                </Button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};
