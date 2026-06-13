'use server';

export {
    completeMaterial,
    rateMaterial,
    removeCompletedMaterial,
    removeMaterialRating,
    removeSavedMaterial,
    saveMaterial,
} from './actions/materialInteractions';
export {
    createJobAlert,
    deleteJobAlert,
    toggleJobAlert,
} from './actions/jobAlerts';
export {
    completeReminder,
    createReminder,
    deleteReminder,
    toggleReminder,
} from './actions/reminders';
export {
    createLegalUpdateSubscription,
    deleteLegalUpdateSubscription,
    toggleLegalUpdateSubscription,
} from './actions/legalUpdateSubscriptions';
export {
    removeSavedJobOffer,
    saveJobOffer,
} from './actions/jobOfferInteractions';
export { reportDriverZoneContent } from './actions/reports';
export { updateDriverZoneUserPreferences } from './actions/preferences';
export {
    resolveDriverZoneReports,
    resolveDriverZoneSubmission,
} from './actions/moderation';
export {
    renewJobOffer,
    submitEducationalMaterial,
    submitJobOffer,
} from './actions/submissions';
