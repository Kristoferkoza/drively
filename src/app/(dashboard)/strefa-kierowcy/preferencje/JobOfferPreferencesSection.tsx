'use client';

import { useState } from 'react';

import type { SelectOption } from '@/components/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface JobOfferPreferencesSectionProps {
    options: SelectOption[];
    selectedValues: string[];
    interestedInJobOffers: boolean;
}

export const JobOfferPreferencesSection = ({
    options,
    selectedValues,
    interestedInJobOffers,
}: JobOfferPreferencesSectionProps) => {
    const [selectedJobOfferTypes, setSelectedJobOfferTypes] = useState<
        string[]
    >(interestedInJobOffers ? selectedValues : []);
    const [isNotInterested, setIsNotInterested] = useState(
        !interestedInJobOffers,
    );

    const toggleJobOfferType = (value: string, checked: boolean) => {
        setSelectedJobOfferTypes((currentValues) => {
            if (checked) return [...currentValues, value];
            return currentValues.filter(
                (currentValue) => currentValue !== value,
            );
        });
    };

    const toggleNotInterested = (checked: boolean) => {
        setIsNotInterested(checked);
        if (checked) setSelectedJobOfferTypes([]);
    };

    return (
        <section className="space-y-3">
            <div className="space-y-1">
                <h2 className="text-base font-bold">Typy ofert pracy</h2>
                <p className="text-muted-foreground text-sm">
                    Zaznacz role, które mogą być dla Ciebie ciekawe po kursie
                    albo w karierze zawodowej. Jeżeli robisz prawo jazdy tylko
                    prywatnie, możesz wyłączyć rekomendacje ofert pracy.
                </p>
            </div>

            <input
                type="hidden"
                name="interestedInJobOffers"
                value={isNotInterested ? 'false' : 'true'}
            />

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {options.map((option) => {
                    const id = `jobOfferTypes-${option.value}`;
                    const checked = selectedJobOfferTypes.includes(
                        option.value,
                    );

                    return (
                        <Label
                            key={option.value}
                            htmlFor={id}
                            className="flex items-start gap-3 rounded-lg border p-4 text-sm leading-relaxed"
                            aria-disabled={isNotInterested}
                        >
                            <Checkbox
                                id={id}
                                name="jobOfferTypes"
                                value={option.value}
                                checked={checked}
                                disabled={isNotInterested}
                                onCheckedChange={(nextChecked) => {
                                    toggleJobOfferType(
                                        option.value,
                                        nextChecked === true,
                                    );
                                }}
                                className="mt-0.5"
                            />
                            <span>{option.label}</span>
                        </Label>
                    );
                })}
            </div>

            <Label
                htmlFor="jobOfferTypes-notInterested"
                className="flex items-start gap-3 rounded-lg border p-4 text-sm leading-relaxed"
            >
                <Checkbox
                    id="jobOfferTypes-notInterested"
                    checked={isNotInterested}
                    onCheckedChange={(nextChecked) => {
                        toggleNotInterested(nextChecked === true);
                    }}
                    className="mt-0.5"
                />
                <span>
                    Nie interesują mnie żadne oferty pracy ani rekomendacje
                    zawodowe w Strefie kierowcy.
                </span>
            </Label>
        </section>
    );
};
