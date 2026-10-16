import { privatePageMetadata } from '@/lib/seo/metadata';

import { SchoolOrganizationSettingsForm } from '../components/settings/SchoolOrganizationSettingsForm';
import { renderSchoolSettingsPage } from '../lib/settings/render-school-settings-page';

export const metadata = privatePageMetadata(
    'Organizacja szkoły',
    'Konfiguruj strukturę, ustawienia organizacyjne i zasady działania szkoły.',
);

export default renderSchoolSettingsPage({
    title: 'Organizacja',
    description:
        'Uzupełnij dane rejestrowe szkoły i sprawdź liczniki: ilu macie pracowników i pojazdów.',
    render: (settings, { schoolSlug, canEdit, capabilities }) => (
        <SchoolOrganizationSettingsForm
            schoolSlug={schoolSlug}
            organization={settings.organization}
            canEdit={canEdit}
            updatedAt={settings.updatedAt}
            capabilities={capabilities}
        />
    ),
});
