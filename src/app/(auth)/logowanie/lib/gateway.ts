import { requestAuthTokens } from '@/server';

export const loginGateway = (
    email: string,
    password: string,
): Promise<Response> => requestAuthTokens(email, password);
