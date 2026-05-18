import z from 'zod';

const phoneRegex = /^\+?[0-9][0-9\s-]{6,31}$/;

export const userProfileSchema = z
    .object({
        uuid: z.uuid(),

        firstName: z
            .string()
            .trim()
            .min(1, 'Imię jest wymagane')
            .max(120, 'Imię jest zbyt długie'),

        lastName: z
            .string()
            .trim()
            .min(1, 'Nazwisko jest wymagane')
            .max(120, 'Nazwisko jest zbyt długie'),

        email: z
            .email('Nieprawidłowy adres e-mail')
            .max(255, 'E-mail jest zbyt długi'),

        birthDate: z
            .string()
            .trim()
            .min(1, 'Data urodzenia jest wymagana')
            .regex(/^\d{4}-\d{2}-\d{2}$/, 'Nieprawidłowa data urodzenia'),

        phone: z
            .string()
            .trim()
            .min(7, 'Numer telefonu jest zbyt krótki')
            .max(32, 'Numer telefonu jest zbyt długi')
            .regex(phoneRegex, 'Nieprawidłowy numer telefonu'),

        avatarUrl: z
            .string()
            .trim()
            .max(2048, 'URL avatara jest zbyt długi')
            .refine(
                (v) => v === '' || z.url().safeParse(v).success,
                'Nieprawidłowy URL avatara',
            ),
    })
    .transform((profile) => ({
        ...profile,
        fullName: `${profile.firstName} ${profile.lastName}`.trim(),
    }));

export type UserProfile = z.output<typeof userProfileSchema>;
