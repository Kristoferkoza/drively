import 'server-only';

import { refreshAuthTokens } from './auth/client';
import { getInternalApiUrl } from './env';
import { createRequestHeaders, getRequestHeaders } from './headers';

const API_URL = getInternalApiUrl();

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
type JsonBody = object;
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
    const json = !!body && !isFormData;
    const headers = await getRequestHeaders({ json });
    if (!headers) return new Response('Unauthorized', { status: 401 });

    const url = buildUrl(path, params);
    const request: RequestInit & { next?: NextFetchRequestConfig } = {
        method,
        headers,
        body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
        next,
    };

    const response = await fetch(url, request);
    if (response.status !== 401) return response;

    // Persist the rotated tokens where cookies are settable (server actions /
    // route handlers) so the backend's refresh-token rotation does not leave the
    // stored refresh token blacklisted. In a render context this is a no-op write
    // (swallowed) and the shortened access-cookie TTL keeps us out of that path.
    const refreshedAccess = await refreshAuthTokens({ persist: true });
    if (!refreshedAccess) return response;

    return fetch(url, {
        ...request,
        headers: createRequestHeaders(refreshedAccess, { json }),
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
