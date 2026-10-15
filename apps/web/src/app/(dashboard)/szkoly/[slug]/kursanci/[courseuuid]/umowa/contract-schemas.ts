import { z } from 'zod';

import {
    createRawSchema,
    dateSchema,
    decimalNumberSchema,
} from '@/lib/schemas/transforms';

// The training contract. The act does not require it, both sides
// having the same piece of paper is the point.
const studentContractSchema = z.object({
    templateVersion: z.string(),
    privacyNoticeVersion: z.string(),
    privacyNoticePoints: z.array(z.string()),
    school: z.object({
        name: z.string(),
        city: z.string(),
        street: z.string(),
        registryNumber: z.string(),
        phone: z.string(),
        email: z.string(),
    }),
    student: z.object({
        fullName: z.string(),
        birthDate: dateSchema.nullable(),
        email: z.string(),
        phone: z.string(),
    }),
    course: z.object({
        category: z.string(),
        courseLabel: z.string(),
        startedAt: dateSchema.nullable(),
        theoryRequired: z.number(),
        firstAidRequired: z.number(),
        practiceRequired: decimalNumberSchema,
        totalPrice: z.number(),
    }),
    installments: z.array(
        z.object({
            amount: z.number(),
            dueOn: dateSchema,
            note: z.string(),
        }),
    ),
    // From the instalment summary the panel card reads, not recounted here.
    scheduledAmount: z.number(),
    unscheduledAmount: z.number(),
});

export const rawStudentContractSchema = createRawSchema(studentContractSchema);

export type StudentContract = z.infer<typeof studentContractSchema>;
