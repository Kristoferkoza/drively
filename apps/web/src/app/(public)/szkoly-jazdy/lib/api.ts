import 'server-only';

import { schoolsApiPaths } from '@/server/api-paths/schools';
import { publicQuery } from '@/server/public-api';

import {
    publicCitiesSchema,
    publicSitemapSchema,
    rawPublicSchoolDetailsSchema,
    rawPublicSchoolsSchema,
    rawSchoolCourseSchema,
    type PublicCity,
    type PublicSchoolDetails,
    type PublicSchoolListItem,
    type PublicSitemapData,
    type SchoolCourse,
} from './schemas';

const CITY_SCHOOLS_LIMIT = 60;

export const getPublicCities = async (): Promise<PublicCity[]> => {
    const cities = await publicQuery(
        schoolsApiPaths.publicCities.format(),
        publicCitiesSchema,
    );
    return cities ?? [];
};

export const findCityBySlug = async (
    citySlug: string,
): Promise<PublicCity | null> => {
    const cities = await getPublicCities();
    return cities.find((city) => city.citySlug === citySlug) ?? null;
};

export const getCitySchools = async (
    city: PublicCity,
): Promise<PublicSchoolListItem[]> => {
    const page = await publicQuery(
        schoolsApiPaths.search.format(),
        rawPublicSchoolsSchema,
        { params: { miasto: city.city, limit: CITY_SCHOOLS_LIMIT, offset: 0 } },
    );
    // Public search filters city by `icontains`, so it would return schools
    // from other cities for names that are a substring of others (e.g. "Ruda"
    // in "Ruda Slaska"). Landing and JSON-LD ItemList must cover exactly
    // this city - we filter by citySlug (BE-computed, single source of truth).
    return (page?.items ?? []).filter(
        (school) => school.citySlug === city.citySlug,
    );
};

export const getSchoolBySlug = async (
    schoolSlug: string,
): Promise<PublicSchoolDetails | null> => {
    return publicQuery(
        schoolsApiPaths.publicSchoolBySlug.format({ schoolSlug }),
        rawPublicSchoolDetailsSchema,
    );
};

export const getPublicCourseOffer = async (
    courseUuid: string,
): Promise<SchoolCourse | null> => {
    return publicQuery(
        schoolsApiPaths.courseOffer.format({ courseUuid }),
        rawSchoolCourseSchema,
    );
};

export const getPublicSitemapData =
    async (): Promise<PublicSitemapData | null> => {
        return publicQuery(
            schoolsApiPaths.publicSitemap.format(),
            publicSitemapSchema,
        );
    };
