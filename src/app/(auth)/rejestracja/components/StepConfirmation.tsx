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
import { StepHeader } from './StepHeader';

const DataSummary = ({ label, value }: { label: string; value: string }) => (
    <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-bold">{value}</span>
    </div>
);

export const StepConfirmation = () => {
    const { control, watch } = useFormContext<RegisterFormValues>();
    const v = watch();

    return (
        <div className="space-y-5">
            <StepHeader
                title="Potwierdzenie"
                description="Sprawdź dane i zaakceptuj wymagane zgody"
            />

            <div className="bg-muted/30 space-y-3 rounded-2xl p-5">
                <DataSummary
                    label="Imię i nazwisko"
                    value={`${v.firstName} ${v.lastName}`}
                />
                <DataSummary
                    label="Data urodzenia"
                    value={v.birthDate || '-'}
                />
                <DataSummary label="Email" value={v.email || '-'} />
                <DataSummary label="Telefon" value={v.phone || '-'} />
            </div>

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
                                        href="/regulamin"
                                        className="text-primary hover:underline"
                                    >
                                        regulamin
                                    </Link>
                                </label>
                            </div>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={control}
                    name="acceptPrivacy"
                    render={({ field }) => (
                        <FormItem>
                            <div className="flex items-start gap-3">
                                <FormControl>
                                    <Checkbox
                                        id="acceptPrivacy"
                                        checked={field.value}
                                        onCheckedChange={(checked) =>
                                            field.onChange(checked === true)
                                        }
                                        className="mt-0.5"
                                    />
                                </FormControl>
                                <label
                                    htmlFor="acceptPrivacy"
                                    className="cursor-pointer text-sm leading-relaxed"
                                >
                                    Akceptuję{' '}
                                    <Link
                                        href="/polityka-prywatnosci"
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
