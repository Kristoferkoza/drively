import type { LucideIcon } from 'lucide-react';
import { Car, ClipboardCheck, GraduationCap, Mail, Tag } from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';

import { isModuleEnabled } from '@/lib/feature-flags';

import type { NotificationPreferences } from './schemas';

type PreferenceKey = keyof NotificationPreferences;

export type ToggleRowConfig = {
    id: string;
    key: PreferenceKey;
    title: string;
    description: string;
    icon?: LucideIcon;
    iconColor?: BgIconColor;
};

export const CHANNEL_ROWS: ToggleRowConfig[] = [
    {
        id: 'email-notif',
        key: 'email',
        title: 'E-mail',
        // Only lesson reminders and the course review request ever go by e-mail, both gated here.
        description:
            'Przypomnienia o lekcjach i prośba o ocenę kursu przychodzą też na pocztę. Po wyłączeniu zostają tylko w Powiadomieniach.',
        icon: Mail,
        iconColor: 'blue',
    },
];

export const TYPE_ROWS: ToggleRowConfig[] = [
    {
        id: 'lesson-reminders',
        key: 'lessonReminders',
        title: 'Przypomnienia o lekcjach',
        description: 'Powiadomienia przed zaplanowanymi jazdami',
        icon: Car,
        iconColor: 'blue',
    },
    {
        id: 'exam-reminders',
        key: 'examReminders',
        title: 'Przypomnienia o egzaminach',
        description: 'Powiadomienia o zbliżających się egzaminach',
        icon: ClipboardCheck,
        iconColor: 'navy',
    },
    {
        id: 'marketing',
        key: 'marketing',
        title: 'Marketing i promocje',
        description: 'Oferty specjalne i nowości',
        icon: Tag,
        iconColor: 'yellow',
    },
];

export const UI_ROWS: ToggleRowConfig[] = [
    {
        id: 'show-learning-section',
        key: 'showLearningSection',
        title: 'Pokaż sekcję nauki',
        // The switch hides three entries at once, so it names them: turning it
        // off used to take "Moje kursy" out of the menu under the description
        // "element edukacyjny".
        description: isModuleEnabled('marketplace')
            ? 'Pokazuje w menu: Moje kursy, Naukę teorii i Wyszukiwarkę szkół'
            : 'Pokazuje w menu: Moje kursy i Naukę teorii',
        icon: GraduationCap,
        iconColor: 'gray',
    },
];
