import type { SearchCity } from '../schemas';
import {
    DEFAULT_SCHOOL_SEARCH_SORTING,
    DISTANCE_SCHOOL_SEARCH_SORTING,
    type SchoolSearchQueryPatch,
} from '../search-params';

export const DEFAULT_LOCATION_RADIUS_KM = '10';

/** Six decimals is about 10 cm, which is far past what a browser reports. */
const COORDINATE_PRECISION = 6;

interface LocationPointState {
    miasto: string;
    szerokosc: string;
    dlugosc: string;
}

/** Dropping the point drops the distance sort with it, or the list claims an order it cannot compute. */
const getSortWithoutPoint = (currentSorting: string) =>
    currentSorting === DISTANCE_SCHOOL_SEARCH_SORTING
        ? DEFAULT_SCHOOL_SEARCH_SORTING
        : currentSorting;

// A city whose schools were never geocoded has no centroid and still filters
// fine; inventing a point would sort the results by a number nobody measured.
export const cityToLocationPatch = (
    city: SearchCity,
    currentSorting: string,
    currentRadiusKm = '',
): SchoolSearchQueryPatch => {
    if (city.lat == null || city.lng == null) {
        return {
            miasto: city.city,
            szerokosc: null,
            dlugosc: null,
            promienKm: null,
            sortowanie: getSortWithoutPoint(currentSorting),
            strona: 0,
        };
    }

    return {
        miasto: city.city,
        szerokosc: String(city.lat),
        dlugosc: String(city.lng),
        promienKm: currentRadiusKm || DEFAULT_LOCATION_RADIUS_KM,
        sortowanie: DISTANCE_SCHOOL_SEARCH_SORTING,
        strona: 0,
    };
};

export const deviceToLocationPatch = (
    coordinates: { latitude: number; longitude: number },
    currentRadiusKm: string,
): SchoolSearchQueryPatch => ({
    szerokosc: coordinates.latitude.toFixed(COORDINATE_PRECISION),
    dlugosc: coordinates.longitude.toFixed(COORDINATE_PRECISION),
    promienKm: currentRadiusKm || DEFAULT_LOCATION_RADIUS_KM,
    sortowanie: DISTANCE_SCHOOL_SEARCH_SORTING,
    strona: 0,
});

/** The whole country is a real answer, not an empty state: the catalogue is national. */
export const describeLocationPoint = ({
    miasto,
    szerokosc,
    dlugosc,
}: LocationPointState): string => {
    if (miasto) return miasto;
    if (szerokosc && dlugosc) return 'Blisko Ciebie';
    return 'Cała Polska';
};
