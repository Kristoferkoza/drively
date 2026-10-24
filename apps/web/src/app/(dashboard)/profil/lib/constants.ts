import {
    Camera,
    CreditCard,
    KeyRound,
    Link2,
    LogOut,
    Settings,
    Shield,
    User,
    UserCircle,
} from 'lucide-react';

import type { TabOption } from '@/components/tab-nav';

import { isModuleEnabled } from '@/lib/feature-flags';

export const tabOptions: [TabOption, ...TabOption[]] = [
    { value: 'dane', label: 'Dane osobowe', icon: User },
    { value: 'zdjecie', label: 'Zdjęcie profilowe', icon: Camera },
    { value: 'konto', label: 'Konto', icon: UserCircle },
    { value: 'powiazania', label: 'Powiązania', icon: Link2 },
    // The pilot sells nothing online, so the tab holds only the access a school opens.
    isModuleEnabled('marketplace')
        ? { value: 'platnosci', label: 'Płatności', icon: CreditCard }
        : { value: 'platnosci', label: 'Dostęp do teorii', icon: KeyRound },
    { value: 'bezpieczenstwo', label: 'Bezpieczeństwo', icon: Shield },
    { value: 'preferencje', label: 'Preferencje', icon: Settings },
    { value: 'akcje', label: 'Akcje', icon: LogOut },
];
