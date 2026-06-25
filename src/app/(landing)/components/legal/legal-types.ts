import type { ReactNode } from 'react';

/** A single numbered (§) clause of a legal document. */
export interface LegalSectionData {
    /** Anchor id used by the URL hash and the lane table of contents. */
    id: string;
    /** Paragraph number — rendered as §N, the Polish legal convention. */
    no: number;
    /** Short heading shown both in the body and the lane nav. */
    title: string;
    /** Clause content — semantic JSX (p / ol / ul / strong / a). */
    body: ReactNode;
}

/** Header metadata for a legal document. */
export interface LegalDocumentMeta {
    /** Eyebrow label, e.g. "Dokument prawny". */
    eyebrow: string;
    /** Document title, e.g. "Regulamin". */
    title: string;
    /** One-sentence description shown under the title. */
    lede: string;
    /** Document version, e.g. "1.0". */
    version: string;
    /** Last-updated date as an ISO string (YYYY-MM-DD). */
    updatedAt: string;
}
