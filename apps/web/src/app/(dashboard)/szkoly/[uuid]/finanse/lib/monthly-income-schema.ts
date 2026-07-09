import z from 'zod';

export const monthlyIncomeSchema = z.object({
    month: z.string(),
    fullMonth: z.string(),
    revenue: z.int(),
});

export type MonthlyIncome = z.infer<typeof monthlyIncomeSchema>;
