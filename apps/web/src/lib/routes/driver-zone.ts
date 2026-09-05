import { routePath } from './path';

export const driverZoneRoutes = {
    hub: routePath('/strefa-kierowcy'),
    learnerJourney: routePath('/strefa-kierowcy/droga-do-prawa-jazdy'),
    /** Instructions for one step of the road to a licence (L26-DZ-05). */
    learnerJourneyStep: routePath(
        '/strefa-kierowcy/droga-do-prawa-jazdy/{stepSlug}',
    ),
    exam: routePath('/strefa-kierowcy/egzamin'),
    formalities: routePath('/strefa-kierowcy/formalnosci'),
    afterPassing: routePath('/strefa-kierowcy/po-zdaniu'),
    driverReminders: routePath('/strefa-kierowcy/po-zdaniu/przypomnienia'),
    probationPeriod: routePath('/strefa-kierowcy/po-zdaniu/okres-probny'),
    /**
     * Public, unlike the probation calculator next to it: nothing here is
     * personal, and somebody who has just collected 12 points searches for it
     * from outside the product.
     */
    hazardTraining: routePath(
        '/strefa-kierowcy/po-zdaniu/szkolenie-po-12-punktach',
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
