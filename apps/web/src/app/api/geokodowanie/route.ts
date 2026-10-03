import { NextResponse, type NextRequest } from 'next/server';

import { z } from 'zod';

import { BRAND_NAME } from '@/lib/brand';
import { buildGeocodingQuery } from '@/lib/geocoding/address-query';
import { createGeocodingThrottle } from '@/lib/geocoding/throttle';
import { getCurrentUser } from '@/server/auth/user';

export const dynamic = 'force-dynamic';

// Nominatim, called from the server: the usage policy requires a `User-Agent` a browser
// cannot set, and the school's IP stays out of a third party's logs. Production must add
// a contact address.
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const USER_AGENT = `${BRAND_NAME}/1.0 (panel szkoly jazdy)`;

// The one route handler that does not go through the backend, so its rate limits do not see it.
const geocodingThrottle = createGeocodingThrottle();

// Only the fields we use, validated at the boundary like any other external
// response: a geocoder that changes its shape must fail loudly here, not paint
// `undefined` into the coordinates of a school.
const nominatimResultSchema = z.object({
    lat: z.string(),
    lon: z.string(),
    display_name: z.string(),
});

const coordinateFromString = (value: string, limit: number) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || Math.abs(parsed) > limit) return null;
    // Six decimals is roughly 0.1 m: more precision than a school address has,
    // and it matches the step the form used to ask people to type by hand.
    return Number(parsed.toFixed(6));
};

export const GET = async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user) {
        return NextResponse.json(
            { detail: 'Wymagane jest zalogowanie.' },
            { status: 401 },
        );
    }

    // The address arrives in parts so the query is built (and normalised) in
    // one testable place instead of in every caller.
    const params = request.nextUrl.searchParams;
    const query = buildGeocodingQuery({
        street: params.get('ulica'),
        postalCode: params.get('kod'),
        city: params.get('miasto'),
    });

    if (!query) {
        return NextResponse.json(
            { detail: 'Podaj adres do wyszukania.' },
            { status: 400 },
        );
    }

    const verdict = geocodingThrottle(user.uuid);
    if (!verdict.allowed) {
        return NextResponse.json(
            {
                detail: 'Za dużo wyszukiwań adresu naraz. Spróbuj ponownie za chwilę.',
            },
            {
                status: 429,
                headers: { 'Retry-After': String(verdict.retryAfterSeconds) },
            },
        );
    }

    const url = new URL(NOMINATIM_URL);
    url.searchParams.set('q', query);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('limit', '1');
    url.searchParams.set('countrycodes', 'pl');
    url.searchParams.set('accept-language', 'pl');

    let response: Response;
    try {
        response = await fetch(url, {
            headers: { 'User-Agent': USER_AGENT },
            signal: AbortSignal.timeout(8000),
        });
    } catch {
        return NextResponse.json(
            { detail: 'Nie udało się połączyć z wyszukiwarką adresów.' },
            { status: 502 },
        );
    }

    if (!response.ok) {
        return NextResponse.json(
            { detail: 'Wyszukiwarka adresów odpowiedziała błędem.' },
            { status: 502 },
        );
    }

    const parsed = z
        .array(nominatimResultSchema)
        .safeParse(await response.json());
    if (!parsed.success) {
        return NextResponse.json(
            { detail: 'Wyszukiwarka adresów zwróciła nieznany format.' },
            { status: 502 },
        );
    }

    const first = parsed.data[0];
    const latitude = first ? coordinateFromString(first.lat, 90) : null;
    const longitude = first ? coordinateFromString(first.lon, 180) : null;

    if (!first || latitude === null || longitude === null) {
        return NextResponse.json(
            { detail: 'Nie znaleziono tego adresu na mapie.' },
            { status: 404 },
        );
    }

    return NextResponse.json({
        latitude,
        longitude,
        label: first.display_name,
    });
};
