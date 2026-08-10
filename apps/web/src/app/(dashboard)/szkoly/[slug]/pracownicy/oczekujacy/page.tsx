import { SchoolCodeDisplay } from '@/components/school-code/SchoolCodeDisplay';

import { privatePageMetadata } from '@/lib/seo/metadata';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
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
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['staff:manage'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
    const { schoolDetails } = access;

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
