import { useState } from 'react';

import type { SetSchoolSearchQueryState } from './school-search-query-state';
import { DISTANCE_SCHOOL_SEARCH_SORTING } from './school-search-query-state';

const DEFAULT_LOCATION_RADIUS_KM = '10';

interface UseSchoolSearchLocationParams {
    promienKm: string;
    setFilters: SetSchoolSearchQueryState;
}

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
                void setFilters({
                    szerokosc: position.coords.latitude.toFixed(6),
                    dlugosc: position.coords.longitude.toFixed(6),
                    promienKm: promienKm || DEFAULT_LOCATION_RADIUS_KM,
                    sortowanie: DISTANCE_SCHOOL_SEARCH_SORTING,
                    strona: 0,
                });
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
