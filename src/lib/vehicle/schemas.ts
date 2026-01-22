import z from 'zod';

export const vehicleSchema = z.object({
    uuid: z.uuid(),
    brand: z.string(),
    model: z.string(),
    year: z.number().int(),
    category: z.string(),
    imageUrl: z.string().optional(),
});

export type Vehicle = z.infer<typeof vehicleSchema>;
