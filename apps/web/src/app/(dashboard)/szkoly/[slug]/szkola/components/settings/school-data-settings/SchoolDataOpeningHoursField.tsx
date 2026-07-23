'use client';

import type { Control } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';

import type { SchoolSettingsDataUpdateInput } from '../../../lib/settings/schemas';

const openingHoursPlaceholder = [
    'Biuro: Pon-Pt 9:00-17:00',
    'Infolinia: Pon-Pt 8:00-20:00',
    'Jazdy: Pon-Sob 7:00-21:00',
].join('\n');

const openingHoursTemplates = [
    {
        label: 'Biuro + infolinia',
        value: [
            'Biuro: Pon-Pt 9:00-17:00',
            'Infolinia: Pon-Pt 8:00-20:00, Sob 9:00-14:00',
        ].join('\n'),
    },
    {
        label: 'Biuro + jazdy',
        value: ['Biuro: Pon-Pt 10:00-18:00', 'Jazdy: Pon-Sob 7:00-21:00'].join(
            '\n',
        ),
    },
    {
        label: 'Kontakt po umówieniu',
        value: [
            'Biuro: spotkania po wcześniejszym umówieniu',
            'Infolinia: Pon-Pt 9:00-18:00',
        ].join('\n'),
    },
] as const;

interface SchoolDataOpeningHoursFieldProps {
    control: Control<SchoolSettingsDataUpdateInput>;
    disabled: boolean;
}

export const SchoolDataOpeningHoursField = ({
    control,
    disabled,
}: SchoolDataOpeningHoursFieldProps) => (
    <FormField
        control={control}
        name="openingHours"
        render={({ field }) => (
            <FormItem className="sm:col-span-2">
                <div className="space-y-1">
                    <FormLabel>Godziny pracy i kontaktu</FormLabel>
                    <FormDescription>
                        Wpisz osobno godziny biura, infolinii, jazd lub spotkań.
                        Każdą informację możesz dodać w nowej linii.
                    </FormDescription>
                </div>
                <FormControl>
                    <Textarea
                        {...field}
                        value={field.value ?? ''}
                        disabled={disabled}
                        rows={4}
                        placeholder={openingHoursPlaceholder}
                    />
                </FormControl>
                <div className="flex flex-wrap gap-2">
                    {openingHoursTemplates.map((template) => (
                        <Button
                            key={template.label}
                            type="button"
                            variant="outline"
                            size="xs"
                            disabled={disabled}
                            onClick={() => field.onChange(template.value)}
                        >
                            {template.label}
                        </Button>
                    ))}
                </div>
                <FormMessage />
            </FormItem>
        )}
    />
);
