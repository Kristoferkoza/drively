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

// An empty media type is the backend's way of saying "this question is text
// only", so it is a value the contract allows, not a missing field.
const mediaTypeSchema = z.enum(['image', 'video', '']);

const manifestQuestionSchema = z.object({
    id: z.string().min(1),
    contentHash: z.string().min(1),
    mediaUrl: mediaUrlSchema,
    mediaType: mediaTypeSchema,
    mediaBytes: z.number().int().nonnegative(),
});

const scopeSchema = z.enum(['basic', 'specialist']);

const examRulesSchema = z.object({
    blueprint: z.array(
        z.object({
            scope: scopeSchema,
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
/**
 * How an exam is drawn and timed, as data rather than a second copy of the rule.
 *
 * The blueprint and the clocks live in `apps/theory/constants.py`. The phone
 * draws by them offline, but does not own them, so changing the exam does not
 * need a new app release.
 */
export type ExamRules = z.infer<typeof examRulesSchema>;

// GET /api/v1/theory/catalog/bundle/ (backend TheoryCatalogBundleSerializer).
const bundleQuestionSchema = z.object({
    id: z.string().min(1),
    contentHash: z.string().min(1),
    scope: scopeSchema,
    points: z.number().int().positive(),
    category: z.string(),
    text: z.string().min(1),
    // Offline feedback is impossible without it. Online the exam endpoints
    // withhold this until a session finishes; that property does not hold for a
    // downloaded catalog, and the spec records it as a decision.
    correctAnswer: z.string().min(1),
    explanation: z.string(),
    mediaType: mediaTypeSchema,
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
export type BundleQuestion = z.infer<typeof bundleQuestionSchema>;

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

// POST /api/v1/theory/exam-sessions/offline/ (backend OfflineExamSessionUploadView).
//
// Answers travel, points do not: the score shown offline is a preview and the
// server recomputes it from its own questions, so the exam history stays a
// record rather than a field the device fills in.
export type OfflineExamUploadBody = {
    clientSessionId: string;
    licenseCategory: string;
    startedAt: string;
    finishedAt: string;
    answers: {
        sourceQuestionId: string;
        selectedAnswer: string | null;
        timedOut: boolean;
        answeredAt: string;
    }[];
};

const offlineExamUploadResultSchema = z.object({
    sessionId: z.string().min(1),
    score: z.number().int().nonnegative(),
    maxScore: z.number().int().positive(),
    passed: z.boolean(),
    /** Answers to questions the catalog no longer has; normally zero. */
    skippedQuestions: z.number().int().nonnegative(),
});

export type OfflineExamUploadResult = z.infer<
    typeof offlineExamUploadResultSchema
>;

export function uploadOfflineExam(
    body: OfflineExamUploadBody,
): Promise<OfflineExamUploadResult> {
    return apiFetch('/api/v1/theory/exam-sessions/offline/', {
        method: 'POST',
        body,
    }).then((data) => offlineExamUploadResultSchema.parse(data));
}
