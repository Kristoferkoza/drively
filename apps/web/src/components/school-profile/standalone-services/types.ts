import type { PublicSchoolService } from '@/components/school-profile/schemas';

export interface SelectedStandaloneServiceSummary {
    service: PublicSchoolService;
    quantity: number;
    unitPrice: number;
    regularUnitPrice: number;
    totalPrice: number;
    hasStudentPrice: boolean;
    hasQuantityDiscount: boolean;
}

export type StandaloneServiceQuantities = Record<string, number>;
