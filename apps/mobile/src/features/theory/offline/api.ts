import { z } from 'zod';

import { apiFetch } from '@/lib/api/client';

import { toAbsoluteMediaUrl } from '../api';

/**
 * The backend answers a root-relative path because the web app proxies it.
 * React Native has no origin to resolve against, so the raw string is not a
 * location and a download of it fails. An empty address stays empty: it means
 * the mobile variant has not been built yet, not that the file lives at the API
 * root.
 */
const mediaUrlSchema = z
    .string()
    .transform((url) => (url ? (toAbsoluteMediaUrl(url) ?? '') : ''));

// GET /api/v1/theory/catalog/manifest/ (backend TheoryCatalogManifestSerializer).
//
// The manifest is a declaration of the complete catalog, not a list of changes:
// anything held locally and absent here has been withdrawn and must go. That is
// why there is no separate "removed" field to parse.
const releaseSchema = z.object({
    version: z.string().min(1),
    publishedAt: z.string().nullable(),
    sourceFileName: z.string().optional(),
});

const layerSchema = z.object({
    questionCount: z.number().int().nonnegative(),
    bytes: z.number().int().nonnegative(),
});

const manifestQuestionSchema = z.object({
    id: z.string().min(1),
    contentHash: z.string().min(1),
    mediaUrl: mediaUrlSchema,
    mediaType: z.string(),
    mediaBytes: z.number().int().nonnegative(),
});

const examRulesSchema = z.object({
    blueprint: z.array(
        z.object({
            scope: z.string().min(1),
            points: z.number().int().positive(),
            count: z.number().int().positive(),
        }),
    ),
    totalSeconds: z.number().int().positive(),
    basicReadSeconds: z.number().int().positive(),
    basicAnswerSeconds: z.number().int().positive(),
    specialistTotalSeconds: z.number().int().positive(),
    passScore: z.number().int().positive(),
});

export const catalogManifestSchema = z.object({
    release: releaseSchema,
    licenseCategory: z.string().min(1),
    layers: z.object({
        text: layerSchema,
        images: layerSchema,
        videos: layerSchema,
    }),
    questions: z.array(manifestQuestionSchema),
    exam: examRulesSchema,
    accessExpiresAt: z.string().nullable(),
});

export type CatalogManifest = z.infer<typeof catalogManifestSchema>;
export type ManifestQuestion = z.infer<typeof manifestQuestionSchema>;

// GET /api/v1/theory/catalog/bundle/ (backend TheoryCatalogBundleSerializer).
const bundleQuestionSchema = z.object({
    id: z.string().min(1),
    contentHash: z.string().min(1),
    scope: z.string().min(1),
    points: z.number().int().positive(),
    category: z.string(),
    text: z.string().min(1),
    // Offline feedback is impossible without it. Online the exam endpoints
    // withhold this until a session finishes; that property does not hold for a
    // downloaded catalog, and the spec records it as a decision.
    correctAnswer: z.string().min(1),
    explanation: z.string(),
    mediaType: z.string(),
    mediaUrl: mediaUrlSchema,
    mediaBytes: z.number().int().nonnegative(),
    options: z.array(
        z.object({
            key: z.string().min(1),
            label: z.string(),
            order: z.number().int().nonnegative(),
        }),
    ),
});

const bundleSchema = z.object({
    release: releaseSchema,
    licenseCategory: z.string().min(1),
    questions: z.array(bundleQuestionSchema),
});

export type CatalogBundle = z.infer<typeof bundleSchema>;

export function fetchCatalogManifest(
    licenseCategory: string,
): Promise<CatalogManifest> {
    return apiFetch(
        `/api/v1/theory/catalog/manifest/?licenseCategory=${encodeURIComponent(licenseCategory)}`,
    ).then((data) => catalogManifestSchema.parse(data));
}

export function fetchCatalogBundle(
    licenseCategory: string,
): Promise<CatalogBundle> {
    return apiFetch(
        `/api/v1/theory/catalog/bundle/?licenseCategory=${encodeURIComponent(licenseCategory)}`,
    ).then((data) => bundleSchema.parse(data));
}

/** Layers the user picks from on the download screen. */
export type MediaLayer = 'images' | 'videos';

/**
 * Questions a layer makes available offline, and what they weigh.
 *
 * A question whose media the user did not download is not offered offline at
 * all: answering a road-situation question without seeing the situation is
 * guessing, and a study product must not teach guessing.
 */
export function questionsForLayer(
    manifest: CatalogManifest,
    layer: MediaLayer,
): ManifestQuestion[] {
    const wanted = layer === 'images' ? 'image' : 'video';
    return manifest.questions.filter(
        (question) => question.mediaType === wanted,
    );
}

/** Media files a chosen set of layers requires, skipping variants not built yet. */
export function downloadableFiles(
    manifest: CatalogManifest,
    layers: MediaLayer[],
): ManifestQuestion[] {
    return layers
        .flatMap((layer) => questionsForLayer(manifest, layer))
        .filter(
            (question) => question.mediaUrl !== '' && question.mediaBytes > 0,
        );
}

/** Total bytes for the text layer plus every chosen media layer. */
export function totalBytesFor(
    manifest: CatalogManifest,
    layers: MediaLayer[],
): number {
    return layers.reduce(
        (total, layer) => total + manifest.layers[layer].bytes,
        manifest.layers.text.bytes,
    );
}
