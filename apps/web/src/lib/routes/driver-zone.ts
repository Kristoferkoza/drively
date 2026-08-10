import { routePath } from './path';

export const driverZoneRoutes = {
    hub: routePath('/strefa-kierowcy'),
    moderationSubmissions: routePath('/strefa-kierowcy/moderacja/oczekujace'),
    preferences: routePath('/strefa-kierowcy/preferencje'),
    forMe: routePath('/strefa-kierowcy/dla-mnie'),
    learnerJourney: routePath('/strefa-kierowcy/droga-do-prawa-jazdy'),
    /** Instructions for one step of the road to a licence (L26-DZ-05). */
    learnerJourneyStep: routePath(
        '/strefa-kierowcy/droga-do-prawa-jazdy/{stepSlug}',
    ),
    exam: routePath('/strefa-kierowcy/egzamin'),
    careerGuide: routePath('/strefa-kierowcy/kariera-kierowcy'),
    careerRequirementCalculator: routePath(
        '/strefa-kierowcy/kariera-kierowcy/kalkulator',
    ),
    formalities: routePath('/strefa-kierowcy/formalnosci'),
    afterPassing: routePath('/strefa-kierowcy/po-zdaniu'),
    driverReminders: routePath('/strefa-kierowcy/po-zdaniu/przypomnienia'),
    probationPeriod: routePath('/strefa-kierowcy/po-zdaniu/okres-probny'),
    tools: routePath('/strefa-kierowcy/narzedzia'),
    materialComparison: routePath(
        '/strefa-kierowcy/narzedzia/porownywarka-materialow',
    ),
    educationalMaterials: routePath('/strefa-kierowcy/materialy'),
    savedEducationalMaterials: routePath('/strefa-kierowcy/materialy/zapisane'),
    completedEducationalMaterials: routePath(
        '/strefa-kierowcy/materialy/przerobione',
    ),
    educationalMaterialDetails: routePath(
        '/strefa-kierowcy/materialy/{postUuid}',
    ),
    legalUpdates: routePath('/strefa-kierowcy/aktualnosci'),
    legalUpdateSubscriptions: routePath(
        '/strefa-kierowcy/aktualnosci/powiadomienia',
    ),
    legalUpdateDetails: routePath('/strefa-kierowcy/aktualnosci/{postUuid}'),
} as const;
