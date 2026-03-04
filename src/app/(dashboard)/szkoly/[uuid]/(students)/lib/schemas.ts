import { z } from 'zod';

export const studentsCardStatsSchema = z.object({
    activeStudents: z.int(),
    newStudentsThisMonth: z.int(),
    unassignedActiveStudents: z.int(),
});

export type StudentsCardStats = z.infer<typeof studentsCardStatsSchema>;
