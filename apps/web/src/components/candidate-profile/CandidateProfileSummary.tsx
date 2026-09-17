import { IdCardIcon } from 'lucide-react';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import type { CandidateProfile } from '@/lib/candidate-profile/schemas';
import { describeCandidateProfileStatus } from '@/lib/candidate-profile/status';
import { displayPkkNumber } from '@/lib/pkk';

// Answers "where is my PKK profile", which formalities never did. Read-only: the
// school records the number once it receives the PKK document.
export const CandidateProfileSummary = ({
    profiles,
}: {
    profiles: CandidateProfile[];
}) => (
    <Card>
        <CardHeader>
            <CardTitle>Profil kandydata na kierowcę</CardTitle>
            <CardDescription>
                {profiles.length === 0
                    ? 'Numer PKK dostaniesz w starostwie. Przekaż go szkole, a szkoła wpisze go przy dokumencie.'
                    : 'Szkoła pobiera profil na czas szkolenia i zwalnia go po egzaminie.'}
            </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
            {profiles.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                    Nie masz tu jeszcze żadnego profilu.
                </p>
            ) : (
                <ul className="space-y-2">
                    {profiles.map((profile) => (
                        <li
                            key={profile.uuid}
                            className="flex flex-wrap items-baseline gap-x-2 text-sm"
                        >
                            <IdCardIcon
                                aria-hidden="true"
                                className="text-muted-foreground size-4 shrink-0 self-center"
                            />
                            <span className="font-bold">
                                Kat. {profile.category}
                            </span>
                            <span>
                                {displayPkkNumber(profile.pkkNumber) ||
                                    'bez numeru'}
                            </span>
                            <span className="text-muted-foreground">
                                {describeCandidateProfileStatus(profile)}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </CardContent>
    </Card>
);
