import { NextResponse } from 'next/server';

import type { z } from 'zod';

import { parseApiErrorMessage } from '@/lib/api-errors';

import { api } from './api';

interface JsonPostProxyOptions<
    TRequest extends z.ZodType<object>,
    TResponse extends z.ZodType,
    TParams,
> {
    /** Validates the body before anything reaches the backend. */
    requestSchema: TRequest;
    /** Validates what comes back, so a contract drift fails here and not in a component. */
    responseSchema: TResponse;
    /** A route with dynamic segments builds the backend path from its params. */
    path: string | ((params: TParams) => string);
    /** Shown when the body does not validate. Names what the caller got wrong. */
    invalidRequestMessage: string;
    /** Fallback when the backend refuses and says nothing readable. */
    failureMessage: string;
}

// The validation stays at the edge: an unparsed body never reaches the backend and
// an unparsed answer never reaches a component.
export const jsonPostProxy =
    <
        TRequest extends z.ZodType<object>,
        TResponse extends z.ZodType,
        TParams = unknown,
    >({
        requestSchema,
        responseSchema,
        path,
        invalidRequestMessage,
        failureMessage,
    }: JsonPostProxyOptions<TRequest, TResponse, TParams>) =>
    async (request: Request, context: { params: Promise<TParams> }) => {
        const body: unknown = await request.json().catch(() => null);
        const parsedBody = requestSchema.safeParse(body);

        if (!parsedBody.success) {
            return NextResponse.json(
                { message: invalidRequestMessage },
                { status: 400 },
            );
        }

        const backendPath =
            typeof path === 'string' ? path : path(await context.params);
        const response = await api.post(backendPath, parsedBody.data);

        if (!response.ok) {
            return NextResponse.json(
                {
                    message: await parseApiErrorMessage(
                        response,
                        failureMessage,
                    ),
                },
                { status: response.status },
            );
        }

        return NextResponse.json(responseSchema.parse(await response.json()));
    };
