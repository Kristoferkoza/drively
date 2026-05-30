import z from 'zod';

export const gearboxSchema = z.enum(['manual', 'automatic']);

export type Gearbox = z.infer<typeof gearboxSchema>;
