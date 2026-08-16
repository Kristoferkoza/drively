import { privatePageMetadata } from '@/lib/seo/metadata';

import { SchoolOrganizationSettingsForm } from '../components/settings/SchoolOrganizationSettingsForm';
import { renderSchoolSettingsPage } from '../lib/settings/renderSchoolSettingsPage';

export const metadata = privatePageMetadata(
    'Organizacja szkoły',
    'Konfiguruj strukturę, ustawienia organizacyjne i zasady działania szkoły.',
);

export default renderSchoolSettingsPage({
    title: 'Organizacja',
    description:
        'Uzupełnij dane rejestrowe szkoły i sprawdź liczniki: ilu macie pracowników i pojazdów.',
    render: (settings, { schoolSlug, canEdit }) => (
        <SchoolOrganizationSettingsForm
            schoolSlug={schoolSlug}
            organization={settings.organization}
            canEdit={canEdit}
        />
    ),
});
