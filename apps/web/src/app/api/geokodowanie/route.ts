import { NextResponse, type NextRequest } from 'next/server';

import { z } from 'zod';

import { BRAND_NAME } from '@/lib/brand';
import { buildGeocodingQuery } from '@/lib/geocoding/address-query';
import { getCurrentUser } from '@/server/auth/user';

export const dynamic = 'force-dynamic';

// Nominatim is the OpenStreetMap geocoder. It is called from the server, not
// the browser: a browser cannot set `User-Agent`, which the usage policy
// requires, and going through the server keeps the school's IP out of a third
// party's logs. The policy also caps this at one request per second, which a
// button press in a settings form cannot exceed.
//
// Production note: the policy asks for a contact address in the agent string.
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const USER_AGENT = `${BRAND_NAME}/1.0 (panel szkoly jazdy)`;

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
