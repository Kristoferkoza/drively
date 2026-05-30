import z from 'zod';

const normalizeSchoolJoinCode = (value: string) =>
    value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

export const schoolCodeSchema = z.object({
    code: z
        .string()
        .min(1, { error: 'Wpisz kod szkoły' })
        .transform(normalizeSchoolJoinCode)
        .pipe(
            z.string().length(10, {
                error: 'Kod szkoły powinien mieć 10 znaków',
            }),
        ),
});

export type SchoolCode = z.input<typeof schoolCodeSchema>;
