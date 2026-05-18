import { z } from 'zod';

export const loginSchema = z.object({
    email: z.email('Niepoprawna forma adresu e-mail').trim(),
    password: z.string().min(10, 'Hasło powinno zawierać minimum 10 znaków'),
});
