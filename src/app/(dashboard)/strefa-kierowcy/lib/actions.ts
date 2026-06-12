'use server';

export {
    completeMaterial,
    rateMaterial,
    removeCompletedMaterial,
    removeMaterialRating,
    removeSavedMaterial,
    saveMaterial,
} from './actions/materialInteractions';
export { createJobAlert, deleteJobAlert, toggleJobAlert } from './actions/jobAlerts';
export {
    removeSavedJobOffer,
    saveJobOffer,
} from './actions/jobOfferInteractions';
export { reportDriverZoneContent } from './actions/reports';
export {
    resolveDriverZoneReports,
    resolveDriverZoneSubmission,
} from './actions/moderation';
export {
    renewJobOffer,
    submitEducationalMaterial,
    submitJobOffer,
} from './actions/submissions';
