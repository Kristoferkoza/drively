import { ShieldCheck } from 'lucide-react';

import { NoticeBox } from '@/components/NoticeBox';

export const DriverZoneModerationInfo = () => (
    <NoticeBox
        title="Treści w Strefie kierowcy są moderowane"
        description={
            'Aktualności prawne publikuje wyłącznie administracja Drivingo. ' +
            'Materiały edukacyjne i oferty pracy mogą być zgłaszane przez zewnętrznych autorów, ' +
            'ale przed publikacją trafiają do weryfikacji. Zgłoszenia użytkowników mają limit 5 minut między kolejnymi publikacjami.'
        }
        Icon={ShieldCheck}
    />
);
