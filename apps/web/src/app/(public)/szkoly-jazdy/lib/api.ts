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
    // Publiczny search filtruje miasto po `icontains`, wiec dla nazw bedacych
    // podciagiem innych (np. "Ruda" w "Ruda Slaska") zwrocilby szkoly z obcych
    // miast. Landing i JSON-LD ItemList musza dotyczyc dokladnie tego miasta -
    // filtrujemy po citySlug (liczonym po stronie BE, jedno zrodlo prawdy).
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
