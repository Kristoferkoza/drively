import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError } from '@/lib/api/client';

import {
    createExamSession,
    fetchExamSession,
    finishExamSession,
    submitExamAnswer,
    type AnswerKey,
    type ExamSession,
} from './api';
import {
    clearStoredExamSession,
    getStoredExamSessionId,
    storeExamSessionId,
} from './examStorage';

const ms = (iso: string) => Date.parse(iso);

export type ExamPhase = 'read' | 'answer';

export type ExamState =
    | 'loading' // restoring a stored session
    | 'idle' // no session, show the start screen
    | 'running' // exam in progress
    | 'done'; // finished/expired, show the result

// Drives the mock exam against the server-authoritative clock. The client only
// renders countdowns off the payload deadlines and force-submits an empty answer
// when a deadline passes (so a stalled question can't freeze the session).
export function useExamSession(licenseCategory: string) {
    const [session, setSession] = useState<ExamSession | null>(null);
    const [state, setState] = useState<ExamState>('loading');
    const [starting, setStarting] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [now, setNow] = useState(() => Date.now());

    // Server/client clock skew: deadlines are server time, so we render against
    // Date.now() + offset. Recomputed on every fresh payload.
    const offsetRef = useRef(0);
    const submitLock = useRef(false);

    const applySession = useCallback(
        (next: ExamSession) => {
            offsetRef.current = ms(next.serverNow) - Date.now();
            setSession(next);
            setState(next.status === 'in-progress' ? 'running' : 'done');
            if (next.status !== 'in-progress') {
                clearStoredExamSession(licenseCategory);
            }
        },
        [licenseCategory],
    );

    // Restore a stored session on mount (do NOT auto-create, creating burns a
    // free daily attempt; the user starts explicitly).
    useEffect(() => {
        let active = true;
        const stored = getStoredExamSessionId(licenseCategory);
        if (!stored) {
            setState('idle');
            return;
        }
        fetchExamSession(stored)
            .then((s) => {
                if (active) applySession(s);
            })
            .catch((e) => {
                if (!active) return;
                // Only a session that is genuinely gone (404) drops its pointer.
                // A transient network/server error must NOT clear it: attempts are
                // counted by sessions created that day, so a blip that discarded
                // the pointer would strand an in-progress exam and show "limit
                // used" while it is still live on the server.
                if (e instanceof ApiError && e.status === 404) {
                    clearStoredExamSession(licenseCategory);
                } else {
                    setError(
                        'Nie udało się wczytać rozpoczętego egzaminu. Sprawdź połączenie i spróbuj ponownie.',
                    );
                }
                setState('idle');
            });
        return () => {
            active = false;
        };
    }, [licenseCategory, applySession]);

    // Tick while running so the countdowns update and timeouts fire.
    useEffect(() => {
        if (state !== 'running') return;
        const id = setInterval(() => setNow(Date.now()), 500);
        return () => clearInterval(id);
    }, [state]);

    const submitAnswer = useCallback(
        async (answer: AnswerKey | null) => {
            if (!session?.currentQuestion || submitLock.current) return;
            submitLock.current = true;
            setSubmitting(true);
            try {
                const next = await submitExamAnswer(
                    session.sessionId,
                    session.currentQuestion.id,
                    answer,
                );
                applySession(next);
            } catch (e) {
                // Stale question (server already advanced), resync.
                if (e instanceof ApiError && e.status === 409) {
                    try {
                        applySession(await fetchExamSession(session.sessionId));
                    } catch {
                        // leave the timeout effect to retry on the next tick
                    }
                }
            } finally {
                submitLock.current = false;
                setSubmitting(false);
            }
        },
        [session, applySession],
    );

    // Auto-submit an empty answer once the current question or the whole exam
    // runs out of time.
    useEffect(() => {
        if (state !== 'running' || !session?.currentQuestion) return;
        const serverNow = Date.now() + offsetRef.current;
        const questionOver =
            serverNow >= ms(session.currentQuestion.deadlineAt);
        const examOver = serverNow >= ms(session.globalDeadlineAt);
        if (questionOver || examOver) void submitAnswer(null);
    }, [now, state, session, submitAnswer]);

    const start = useCallback(async () => {
        setStarting(true);
        setError(null);
        try {
            const s = await createExamSession(licenseCategory);
            storeExamSessionId(licenseCategory, s.sessionId);
            applySession(s);
        } catch (e) {
            setError(
                e instanceof ApiError && e.status === 403
                    ? 'Darmowy limit egzaminów na dziś został wykorzystany.'
                    : 'Nie udało się rozpocząć egzaminu. Spróbuj ponownie.',
            );
        } finally {
            setStarting(false);
        }
    }, [licenseCategory, applySession]);

    const finish = useCallback(async () => {
        if (!session || submitLock.current) return;
        submitLock.current = true;
        try {
            applySession(await finishExamSession(session.sessionId));
        } catch {
            // ignore; the user can retry
        } finally {
            submitLock.current = false;
        }
    }, [session, applySession]);

    // Derived clock for the current question.
    const clock = deriveClock(session, now + offsetRef.current);

    return {
        state,
        session,
        starting,
        submitting,
        error,
        start,
        submitAnswer,
        finish,
        ...clock,
    };
}

function deriveClock(session: ExamSession | null, serverNow: number) {
    const question = session?.currentQuestion;
    if (!session || !question) {
        return {
            phase: 'answer' as ExamPhase,
            questionRemaining: 0,
            globalRemaining: 0,
        };
    }
    const readEnd = ms(question.startedAt) + question.readSeconds * 1000;
    const phase: ExamPhase = serverNow < readEnd ? 'read' : 'answer';
    const questionRemaining = Math.max(
        0,
        Math.ceil((ms(question.deadlineAt) - serverNow) / 1000),
    );
    const globalRemaining = Math.max(
        0,
        Math.ceil((ms(session.globalDeadlineAt) - serverNow) / 1000),
    );
    return { phase, questionRemaining, globalRemaining };
}
