import { z } from 'zod';

export const loginSchema = z.object({
    // An empty field is missing, not malformed: saying "niepoprawna forma" over
    // a field nobody filled in describes the wrong problem.
    email: z
        .string()
        .trim()
        .min(1, { error: 'Podaj adres e-mail' })
        .pipe(z.email({ error: 'Niepoprawna forma adresu e-mail' })),
    // Signing in checks a password that already exists, so the length policy
    // belongs to the screens that set one. Enforcing it here refuses to even
    // send a shorter password that an imported account may still carry.
    password: z.string().min(1, { error: 'Podaj hasło' }),
});
