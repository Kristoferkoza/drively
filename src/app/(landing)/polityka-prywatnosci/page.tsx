import type { Metadata } from 'next';

import { ShieldCheck } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';

import { BRAND_NAME } from '@/lib/brand';

import { LegalDocument } from '../components/legal/LegalDocument';
import { politykaMeta, politykaSections } from './lib/content';

export const metadata: Metadata = {
    title: 'Polityka prywatności',
    description: `Jak ${BRAND_NAME} przetwarza i chroni dane osobowe Użytkowników.`,
};

export default function PolitykaPrywatnosciPage() {
    return (
        <LegalDocument
            meta={politykaMeta}
            iconSlot={<SignTile icon={ShieldCheck} size="lg" />}
            sections={politykaSections}
        />
    );
}
