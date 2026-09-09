import { useState } from 'react';

import type { SetSchoolSearchQueryState } from '@/components/school-search/search-params';

import { deviceToLocationPatch } from './patches';

interface UseSchoolSearchLocationParams {
    promienKm: string;
    setFilters: SetSchoolSearchQueryState;
}

/** Writes the same patch a picked city writes, so the two entry points cannot disagree on sorting. */
export const useSchoolSearchLocation = ({
    promienKm,
    setFilters,
}: UseSchoolSearchLocationParams) => {
    const [isLocating, setIsLocating] = useState(false);
    const [locationError, setLocationError] = useState('');

    const clearLocationError = () => {
        setLocationError('');
    };

    const requestLocation = () => {
        setLocationError('');

        if (!navigator.geolocation) {
            setLocationError('Twoja przeglądarka nie udostępnia lokalizacji.');
            return;
        }

        setIsLocating(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                void setFilters(
                    deviceToLocationPatch(position.coords, promienKm),
                );
                setIsLocating(false);
            },
            () => {
                setLocationError(
                    'Nie udało się pobrać lokalizacji. Sprawdź uprawnienia przeglądarki.',
                );
                setIsLocating(false);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
        );
    };

    return {
        clearLocationError,
        isLocating,
        locationError,
        requestLocation,
    };
};
