import 'server-only';

import { getInternalApiUrl } from './env';
import { getRequestHeaders } from './headers';

const API_URL = getInternalApiUrl();

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
type JsonBody = Record<string, unknown>;
type RequestBody = JsonBody | FormData;

export type QueryParamValue = string | number | boolean | undefined | null;
export type QueryParams = Record<string, QueryParamValue | QueryParamValue[]>;

interface FetchApiOptions {
    body?: RequestBody;
    params?: QueryParams;
    next?: NextFetchRequestConfig;
}

const buildUrl = (path: string, params?: QueryParams): string => {
    const url = new URL(path, API_URL);
    if (!params) return url.toString();

    const appendParam = (key: string, value: QueryParamValue) => {
        if (value == null) return;
        if (typeof value === 'string' && !value.trim()) return;
        if (typeof value === 'number' && !Number.isFinite(value)) return;

        url.searchParams.append(key, String(value));
    };

    Object.entries(params).forEach(([key, value]) => {
        if (Array.isArray(value)) {
            value.forEach((v) => appendParam(key, v));
        } else {
            appendParam(key, value);
        }
    });

    return url.toString();
};

const fetchApi = async (
    method: HttpMethod,
    path: string,
    { body, params, next }: FetchApiOptions = {},
): Promise<Response> => {
    const isFormData = body instanceof FormData;
    const headers = await getRequestHeaders({ json: !!body && !isFormData });
    if (!headers) return new Response('Unauthorized', { status: 401 });

    const url = buildUrl(path, params);
    return fetch(url, {
        method,
        headers,
        body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
        next,
    });
};

export const api = {
    get: (
        path: string,
        params?: QueryParams,
        next?: NextFetchRequestConfig,
    ) => {
        return fetchApi('GET', path, { params, next });
    },
    post: (path: string, body?: JsonBody) => {
        return fetchApi('POST', path, { body });
    },
    postForm: (path: string, body: FormData) => {
        return fetchApi('POST', path, { body });
    },
    patch: (path: string, body?: JsonBody) => {
        return fetchApi('PATCH', path, { body });
    },
    put: (path: string, body?: JsonBody) => {
        return fetchApi('PUT', path, { body });
    },
    del: (path: string, body?: JsonBody) => {
        return fetchApi('DELETE', path, { body });
    },
};
