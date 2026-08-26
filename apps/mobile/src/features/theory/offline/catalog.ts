import type { AnswerKey, PracticeAnswerResult, PracticeQuestion } from '../api';
import type { BundleQuestion, CatalogBundle, ExamRules } from './api';
import {
    downloadedMediaNames,
    mediaFileName,
    mediaFileUri,
    readBundle,
    type OfflineState,
} from './storage';

/**
 * A downloaded question: everything the quiz renders, plus what grading needs.
 *
 * The correct answer sits on the device on purpose. Online the exam endpoints
 * withhold it until a session ends; that property cannot hold for a catalog the
 * user carries, and without it there is no feedback without a network. It is a
 * practice exam, not a state one.
 */
export type OfflineQuestion = PracticeQuestion & {
    correctAnswer: string;
    explanation: string;
    category: string;
};

export type OfflineCatalog = {
    licenseCategory: string;
    releaseVersion: string;
    downloadedAt: string;
    questions: OfflineQuestion[];
    exam: ExamRules;
};

/**
 * Shape the downloaded package into questions the study screens can render.
 *
 * `localMedia` answers where a file sits on this device, or null when the user
 * chose not to download that layer. A question whose material is missing is left
 * out rather than shown as bare text: answering a road-situation question
 * without seeing the situation is guessing, and a study product must not teach
 * guessing (spec D1b).
 */
export function buildOfflineCatalog(
    bundle: CatalogBundle,
    state: OfflineState,
    localMedia: (mediaUrl: string) => string | null,
): OfflineCatalog {
    const questions: OfflineQuestion[] = [];

    for (const question of bundle.questions) {
        if (!question.mediaType) {
            questions.push(toOfflineQuestion(question, null));
            continue;
        }
        const uri = question.mediaUrl ? localMedia(question.mediaUrl) : null;
        if (uri) {
            questions.push(toOfflineQuestion(question, uri));
        }
    }

    return {
        licenseCategory: bundle.licenseCategory,
        releaseVersion: state.releaseVersion,
        downloadedAt: state.downloadedAt,
        questions,
        exam: state.exam,
    };
}

function toOfflineQuestion(
    question: BundleQuestion,
    localUri: string | null,
): OfflineQuestion {
    return {
        sourceQuestionId: question.id,
        scope: question.scope,
        points: question.points,
        category: question.category,
        text: question.text,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        options: [...question.options]
            .sort((a, b) => a.order - b.order)
            .map((option) => ({ key: option.key, label: option.label })),
        media:
            question.mediaType && localUri
                ? {
                      type: question.mediaType,
                      url: localUri,
                      // The catalog's own alt text is generated from the same id
                      // ("Materiał do pytania <id>"), so building it here says
                      // exactly as much and costs the package nothing.
                      alt: `Materiał do pytania ${question.id}`,
                  }
                : null,
    };
}

/** Grade one answer against the downloaded catalog, in the shape the quiz expects. */
export function gradeOfflineAnswer(
    question: OfflineQuestion,
    selectedAnswer: AnswerKey,
    now: Date = new Date(),
): PracticeAnswerResult {
    const isCorrect = selectedAnswer === question.correctAnswer;
    return {
        sourceQuestionId: question.sourceQuestionId,
        selectedAnswer,
        isCorrect,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation || null,
        answeredAt: now.toISOString(),
        resolved: isCorrect,
    };
}

/** Draw `count` questions without repeats, the way the online quick review does. */
export function sample<T>(
    items: T[],
    count: number,
    random: () => number = Math.random,
): T[] {
    const pool = [...items];
    const drawn: T[] = [];
    const wanted = Math.min(count, pool.length);
    for (let index = 0; index < wanted; index += 1) {
        const pick = Math.floor(random() * pool.length);
        drawn.push(...pool.splice(pick, 1));
    }
    return drawn;
}

// ponytail: one cached read keyed by the download stamp. Reading the package is
// a megabyte-scale JSON parse and three screens ask for the same answer, but it
// only changes when a download finishes. Upgrade path: expo-sqlite if a larger
// license category ever makes the parse felt.
let cached: { key: string; catalog: OfflineCatalog } | null = null;

/** Read the package from disk, or null when this device has no usable download. */
export function readOfflineCatalog(
    licenseCategory: string,
    state: OfflineState,
): OfflineCatalog | null {
    const key = `${licenseCategory}|${state.downloadedAt}`;
    if (cached?.key === key) {
        return cached.catalog;
    }

    const bundle = readBundle(licenseCategory);
    if (!bundle) {
        return null;
    }

    const present = downloadedMediaNames(licenseCategory);
    const catalog = buildOfflineCatalog(bundle, state, (mediaUrl) =>
        present.has(mediaFileName(mediaUrl))
            ? mediaFileUri(licenseCategory, mediaUrl)
            : null,
    );
    cached = { key, catalog };
    return catalog;
}

/** Drop the cached package, after a download or a delete changed what is on disk. */
export function forgetCachedCatalog(): void {
    cached = null;
}
