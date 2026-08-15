import { NextResponse } from 'next/server';

import type { z } from 'zod';

import { parseApiErrorMessage } from '@/lib/api-errors';

import { api } from './api';

interface JsonPostProxyOptions<
    TRequest extends z.ZodType<object>,
    TResponse extends z.ZodType,
> {
    /** Validates the body before anything reaches the backend. */
    requestSchema: TRequest;
    /** Validates what comes back, so a contract drift fails here and not in a component. */
    responseSchema: TResponse;
    path: string;
    /** Shown when the body does not validate. Names what the caller got wrong. */
    invalidRequestMessage: string;
    /** Fallback when the backend refuses and says nothing readable. */
    failureMessage: string;
}

/**
 * A route handler that validates a JSON body, forwards it and validates the
 * answer.
 *
 * Three payment routes were this same twenty-line body with a different schema
 * and two different sentences. The validation stays at the edge, where it
 * belongs: an unparsed body never reaches the backend and an unparsed answer
 * never reaches a component.
 */
export const jsonPostProxy =
    <TRequest extends z.ZodType<object>, TResponse extends z.ZodType>({
        requestSchema,
        responseSchema,
        path,
        invalidRequestMessage,
        failureMessage,
    }: JsonPostProxyOptions<TRequest, TResponse>) =>
    async (request: Request) => {
        const body = await request.json().catch(() => null);
        const parsedBody = requestSchema.safeParse(body);

        if (!parsedBody.success) {
            return NextResponse.json(
                { message: invalidRequestMessage },
                { status: 400 },
            );
        }

        const response = await api.post(path, parsedBody.data);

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
