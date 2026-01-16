import Link from 'next/link';

import { useFormContext } from 'react-hook-form';

import { Checkbox } from '@/components/ui/checkbox';
import {
    FormControl,
    FormField,
    FormItem,
    FormMessage,
} from '@/components/ui/form';

import type { RegisterFormValues } from '../lib/schemas';

export const StepConfirmation = () => {
    const { control, watch } = useFormContext<RegisterFormValues>();
    const v = watch();

    return (
        <div className="space-y-5">
            <div className="text-center">
                <h1 className="text-foreground mb-2 text-2xl font-bold">
                    Potwierdzenie
                </h1>
                <p className="text-muted-foreground">
                    Sprawdź dane i zaakceptuj regulamin
                </p>
            </div>

            {/* Summary */}
            <div className="bg-muted/30 space-y-3 rounded-2xl p-5">
                <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Typ konta</span>
                    <span className="font-medium">
                        {v.role === 'student'
                            ? 'Uczeń'
                            : v.role === 'instructor'
                              ? 'Instruktor'
                              : '-'}
                    </span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                        Imię i nazwisko
                    </span>
                    <span className="font-medium">
                        {v.firstName} {v.lastName}
                    </span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Email</span>
                    <span className="font-medium">{v.email}</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Telefon</span>
                    <span className="font-medium">{v.phone}</span>
                </div>

                {v.role === 'instructor' && (
                    <>
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">
                                Kategorie
                            </span>
                            <span className="font-medium">
                                {v.categories.join(', ')}
                            </span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">
                                Szkoły
                            </span>
                            <span className="font-medium">
                                {v.schoolCodes.length}
                            </span>
                        </div>
                    </>
                )}
            </div>

            {/* Checkboxes */}
            <div className="space-y-4">
                <FormField
                    control={control}
                    name="confirmData"
                    render={({ field }) => (
                        <FormItem>
                            <div className="flex items-start gap-3">
                                <FormControl>
                                    <Checkbox
                                        id="confirmData"
                                        checked={field.value}
                                        onCheckedChange={(checked) =>
                                            field.onChange(checked === true)
                                        }
                                        className="mt-0.5"
                                    />
                                </FormControl>
                                <label
                                    htmlFor="confirmData"
                                    className="cursor-pointer text-sm leading-relaxed"
                                >
                                    Potwierdzam, że podane przeze mnie dane są
                                    zgodne z prawdą
                                </label>
                            </div>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={control}
                    name="acceptTerms"
                    render={({ field }) => (
                        <FormItem>
                            <div className="flex items-start gap-3">
                                <FormControl>
                                    <Checkbox
                                        id="acceptTerms"
                                        checked={field.value}
                                        onCheckedChange={(checked) =>
                                            field.onChange(checked === true)
                                        }
                                        className="mt-0.5"
                                    />
                                </FormControl>
                                <label
                                    htmlFor="acceptTerms"
                                    className="cursor-pointer text-sm leading-relaxed"
                                >
                                    Akceptuję{' '}
                                    <Link
                                        href="/terms"
                                        className="text-primary hover:underline"
                                    >
                                        regulamin
                                    </Link>{' '}
                                    oraz{' '}
                                    <Link
                                        href="/privacy"
                                        className="text-primary hover:underline"
                                    >
                                        politykę prywatności
                                    </Link>
                                </label>
                            </div>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            </div>
        </div>
    );
};
