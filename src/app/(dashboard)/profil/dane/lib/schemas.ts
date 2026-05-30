import z from 'zod';

const phoneRegex = /^\+?[0-9][0-9\s-]{6,31}$/;

export const userProfileSchema = z
    .object({
        uuid: z.uuid(),

        firstName: z
            .string()
            .trim()
            .min(1, { error: 'Imię jest wymagane' })
            .max(120, { error: 'Imię jest zbyt długie' }),

        lastName: z
            .string()
            .trim()
            .min(1, { error: 'Nazwisko jest wymagane' })
            .max(120, { error: 'Nazwisko jest zbyt długie' }),

        email: z
            .string()
            .trim()
            .max(255, { error: 'E-mail jest zbyt długi' })
            .pipe(z.email({ error: 'Nieprawidłowy adres e-mail' })),

        birthDate: z
            .string()
            .trim()
            .min(1, { error: 'Data urodzenia jest wymagana' })
            .regex(/^\d{4}-\d{2}-\d{2}$/, {
                error: 'Nieprawidłowa data urodzenia',
            }),

        phone: z
            .string()
            .trim()
            .min(7, { error: 'Numer telefonu jest zbyt krótki' })
            .max(32, { error: 'Numer telefonu jest zbyt długi' })
            .regex(phoneRegex, { error: 'Nieprawidłowy numer telefonu' }),

        avatarUrl: z
            .string()
            .trim()
            .max(2048, { error: 'URL avatara jest zbyt długi' })
            .refine(
                (v) => v === '' || z.url().safeParse(v).success,
                { error: 'Nieprawidłowy URL avatara' },
            ),
    })
    .transform((profile) => ({
        ...profile,
        fullName: `${profile.firstName} ${profile.lastName}`.trim(),
    }));

export type UserProfile = z.output<typeof userProfileSchema>;
