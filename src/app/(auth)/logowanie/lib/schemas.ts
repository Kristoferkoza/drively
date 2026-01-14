import { z } from 'zod';

export const loginSchema = z.object({
    email: z.email('Niepoprawna forma adresu e-mail').trim(),
    password: z.string().min(8, 'Hasło powinno zawierać minimum 8 znaków'),
});
