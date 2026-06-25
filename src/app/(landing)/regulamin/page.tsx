import type { Metadata } from 'next';

import { ScrollText } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';

import { BRAND_NAME } from '@/lib/brand';

import { LegalDocument } from '../components/legal/LegalDocument';
import { regulaminMeta, regulaminSections } from './lib/content';

export const metadata: Metadata = {
    title: 'Regulamin',
    description: `Zasady korzystania z platformy ${BRAND_NAME} — dla kursantów, instruktorów i szkół jazdy.`,
};

export default function RegulaminPage() {
    return (
        <LegalDocument
            meta={regulaminMeta}
            iconSlot={<SignTile icon={ScrollText} size="lg" />}
            sections={regulaminSections}
        />
    );
}
