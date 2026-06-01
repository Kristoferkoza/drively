import type { LicenseCategory, LicenseEligibility } from './schemas';

const formatDate = (date: Date) => date.toLocaleDateString('pl-PL');

interface EligibilityReasonOptions {
    category?: Pick<LicenseCategory, 'existingLicenseMinYears'>;
}

export const getLicenseEligibilityUnavailableReason = (
    eligibility: LicenseEligibility,
    { category }: EligibilityReasonOptions = {},
): string => {
    if (eligibility.status === 'MISSING_BIRTH_DATE') {
        return 'Uzupełnij datę urodzenia w profilu, żeby sprawdzić, kiedy możesz rozpocząć kurs dla tej kategorii.';
    }

    if (eligibility.status === 'REQUIRES_EXISTING_LICENSE') {
        const requiredCategory = eligibility.requiresExistingLicenseCategory;
        const years = category?.existingLicenseMinYears;

        if (requiredCategory && years) {
            return `Ta kategoria wymaga posiadania prawa jazdy kat. ${requiredCategory} od co najmniej ${years} lat.`;
        }

        if (requiredCategory) {
            return `Ta kategoria wymaga wcześniejszego posiadania prawa jazdy kat. ${requiredCategory}.`;
        }
    }

    if (eligibility.eligibleFrom) {
        return `Kurs dla tej kategorii możesz rozpocząć najwcześniej ${formatDate(eligibility.eligibleFrom)}.`;
    }

    return 'Nie spełniasz jeszcze wymagań formalnych dla tej kategorii prawa jazdy.';
};
