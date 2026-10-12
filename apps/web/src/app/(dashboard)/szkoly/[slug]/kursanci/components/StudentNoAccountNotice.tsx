import { NoticeBox } from '@/components/NoticeBox';

import { StudentInvitationButton } from './StudentInvitationButton';

interface StudentNoAccountNoticeProps {
    schoolSlug: string;
    courseUuid: string;
    /** The invitation endpoint takes `students:manage`; without it the notice only warns. */
    canInvite: boolean;
    className?: string;
}

export const StudentNoAccountNotice = ({
    schoolSlug,
    courseUuid,
    canInvite,
    className,
}: StudentNoAccountNoticeProps) => (
    <NoticeBox
        variant="warning"
        size="sm"
        className={className}
        title="Kursant nie ma jeszcze aktywnego konta"
        description={
            canInvite
                ? 'Nie zobaczy wiadomości ani propozycji, dopóki nie ustawi hasła z zaproszenia.'
                : 'Nie zobaczy wiadomości ani propozycji, dopóki nie ustawi hasła. Zaproszenie do konta wysyła osoba zarządzająca kursantami z karty kursanta.'
        }
    >
        {canInvite && (
            <StudentInvitationButton
                schoolSlug={schoolSlug}
                courseUuid={courseUuid}
            />
        )}
    </NoticeBox>
);
