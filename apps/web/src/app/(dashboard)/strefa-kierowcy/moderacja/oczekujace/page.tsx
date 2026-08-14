import { permanentRedirect } from 'next/navigation';

import { editorialRoutes } from '@/lib/routes';

/** The queue moved out of the learner's zone: it was never about the learner. */
const MovedModerationPage = () => {
    permanentRedirect(editorialRoutes.submissions.format());
};

export default MovedModerationPage;
