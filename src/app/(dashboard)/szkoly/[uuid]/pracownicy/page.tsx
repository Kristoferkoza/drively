import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { NoticeBox } from '@/components/NoticeBox';

import { StaffList } from './components/StaffList';
import { exampleStaff } from './lib/mock';

export default async function StaffPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    // TODO: podmień na realne uprawnienia
    const canViewStaff = true;
    const canManageStaff = true;

    if (!canViewStaff) return null;

    const numberOfPendingStaff = 0;
    const staff = exampleStaff;

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Pracownicy"
                icon={Users}
                iconColor="purple"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />

            {canManageStaff &&
                (numberOfPendingStaff > 0 ? (
                    <NoticeBox
                        variant="warning"
                        title={`${numberOfPendingStaff} pracowników oczekuje na zatwierdzenie`}
                        description="Sprawdź listę oczekujących pracowników i zarządzaj ich dostępem do systemu."
                        actionText="Przejdź do zgłoszeń"
                        actionHref={`/szkoly/${uuid}/pracownicy/oczekujacy`}
                    />
                ) : (
                    <NoticeBox
                        variant="info"
                        title="Brak oczekujących zgłoszeń"
                        description="W tej chwili żaden pracownik nie czeka na zatwierdzenie."
                    />
                ))}

            <StaffList staff={staff.items} totalCount={staff.totalCount} />
        </div>
    );
}
