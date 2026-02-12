import type { LicenseCategoryCode } from '@/lib/category';

/**
 * Minimal training hour requirements (PL).
 * Based on the training regulation: §9 lists minima for theory/practice + first-aid hours. :contentReference[oaicite:3]{index=3}
 */
export const getMinimumHours = (
    category: LicenseCategoryCode,
): { theoryMin: number; firstAidMin: number; practiceMin: number } => {
    const fallback = { theoryMin: 0, firstAidMin: 0, practiceMin: 0 };

    switch (category) {
        case 'AM':
            return { theoryMin: 5, firstAidMin: 1, practiceMin: 5 };
        case 'A1':
        case 'A2':
        case 'A':
        case 'B1':
        case 'B':
        case 'T':
            return {
                theoryMin: 26,
                firstAidMin: 4,
                practiceMin: category === 'B' ? 30 : 20,
            };
        case 'B+E':
            return { theoryMin: 0, firstAidMin: 0, practiceMin: 15 };
        case 'C1':
        case 'C':
        case 'D1':
            return {
                theoryMin: 20,
                firstAidMin: 0,
                practiceMin: category === 'C' || category === 'D1' ? 30 : 20,
            };
        case 'C+E':
            return { theoryMin: 0, firstAidMin: 0, practiceMin: 25 };
        case 'D':
            return { theoryMin: 20, firstAidMin: 0, practiceMin: 60 };
        default:
            return fallback;
    }
};
