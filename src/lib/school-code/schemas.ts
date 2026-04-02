import z from 'zod';

export const schoolCodeSchema = z.object({
    code: z.string().min(1, 'Wpisz kod szkoły'),
});

export type SchoolCode = z.input<typeof schoolCodeSchema>;
