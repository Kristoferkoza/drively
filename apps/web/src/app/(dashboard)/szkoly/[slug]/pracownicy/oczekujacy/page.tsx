import { SchoolCodeDisplay } from '@/components/school-code/SchoolCodeDisplay';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { StaffAreaShell } from '../components/StaffAreaShell';
import { PendingStaffList } from './components/PendingStaffList';
import { getPendingStaffRequests } from './lib/api';

export const metadata = privatePageMetadata(
    'Oczekujący pracownicy',
    'Obsługuj zaproszenia i osoby oczekujące na dołączenie do zespołu szkoły.',
);
const PendingStaffPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const { schoolDetails } = await getSchoolAccessOrNotFound(slug, {
        requireCapabilitiesAny: ['staff:manage'],
    });

    const pendingStaff = await getPendingStaffRequests(slug);

    return (
        <StaffAreaShell schoolDetails={schoolDetails}>
            <div className="space-y-4">
                <SchoolCodeDisplay schoolCode={schoolDetails.joinCode} />

                <PendingStaffList
                    schoolSlug={slug}
                    pendingStaff={pendingStaff}
                />
            </div>
        </StaffAreaShell>
    );
};

export default PendingStaffPage;
