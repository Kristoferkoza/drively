import 'server-only';

import { getCities } from '@/components/school-search/api';
import { PUBLIC_SEARCH_CAPABILITIES } from '@/components/school-search/capabilities';
import type { SearchCity } from '@/components/school-search/schemas';

import { schoolsApiPaths } from '@/server/api-paths/schools';
import { publicQuery } from '@/server/public-api';

import {
    publicSitemapSchema,
    rawPublicSchoolDetailsSchema,
    rawPublicSchoolsSchema,
    rawSchoolCourseSchema,
    type PublicSchoolDetails,
    type PublicSchoolListItem,
    type PublicSitemapData,
    type SchoolCourse,
} from './schemas';

const CITY_SCHOOLS_LIMIT = 60;

export const findCityBySlug = async (
    citySlug: string,
): Promise<SearchCity | null> => {
    const cities = await getCities(PUBLIC_SEARCH_CAPABILITIES);
    return cities.find((city) => city.citySlug === citySlug) ?? null;
};

export const getCitySchools = async (
    city: SearchCity,
): Promise<PublicSchoolListItem[]> => {
    const page = await publicQuery(
        schoolsApiPaths.search.format(),
        rawPublicSchoolsSchema,
        {
            params: {
                citySlug: city.citySlug,
                limit: CITY_SCHOOLS_LIMIT,
                offset: 0,
            },
        },
    );
    // The search used to take only a loose `city` name, so this asked for
    // "Ruda" and then dropped the "Ruda Slaska" schools it got back. The
    // backend filters by slug now, so the landing page and its JSON-LD
    // ItemList get exactly this city without a second pass here.
    return page?.items ?? [];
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
