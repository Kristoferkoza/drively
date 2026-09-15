import 'server-only';

import { refreshAuthTokens } from './auth/client';
import { clientAddressHeader } from './client-address';
import { REQUEST_ID_HEADER, getCorrelationId } from './correlation';
import { getBackendTimeoutMs, getInternalApiUrl } from './env';
import { createRequestHeaders, getRequestHeaders } from './headers';
import { buildBackendUrl, type QueryParams } from './url';

const API_URL = getInternalApiUrl();

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
type JsonBody = object;
type RequestBody = JsonBody | FormData;

interface FetchApiOptions {
    body?: RequestBody;
    params?: QueryParams;
    next?: NextFetchRequestConfig;
}

const fetchApi = async (
    method: HttpMethod,
    path: string,
    { body, params, next }: FetchApiOptions = {},
): Promise<Response> => {
    const isFormData = body instanceof FormData;
    const json = !!body && !isFormData;
    const headers = await getRequestHeaders({ json });
    if (!headers) return new Response('Unauthorized', { status: 401 });

    // The same id on the browser request, this call and the backend log line.
    const correlationId = await getCorrelationId();
    const forwarded = await clientAddressHeader();
    const correlated = {
        ...headers,
        [REQUEST_ID_HEADER]: correlationId,
        ...forwarded,
    };

    const url = buildBackendUrl(API_URL, path, params);
    const request: RequestInit & { next?: NextFetchRequestConfig } = {
        method,
        headers: correlated,
        body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
        next,
    };

    const response = await fetch(url, {
        ...request,
        signal: AbortSignal.timeout(getBackendTimeoutMs()),
    });
    if (response.status !== 401) return response;

    // Shared per request: several fetches landing here at once, each starting its
    // own refresh, meant each blacklisting the token the others were about to use.
    // In a render the cookie write is swallowed, and the short TTL avoids that.
    const refreshedAccess = await refreshAuthTokens();
    if (!refreshedAccess) return response;

    return fetch(url, {
        ...request,
        // A fresh bound: the first attempt and the refresh already spent part of the old one.
        signal: AbortSignal.timeout(getBackendTimeoutMs()),
        headers: {
            ...createRequestHeaders(refreshedAccess, { json }),
            [REQUEST_ID_HEADER]: correlationId,
            ...forwarded,
        },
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
