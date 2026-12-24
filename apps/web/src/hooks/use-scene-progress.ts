import { useEffect, useEffectEvent, type RefObject } from 'react';

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/**
 * Reports how far a scene has been scrolled, from 0 to 1. `through` measures a scene taller than
 * the screen from its top to its bottom, `enter` measures a strip as it comes up from below and
 * ends just before the page does.
 */
export const useSceneProgress = (
    ref: RefObject<HTMLElement | null>,
    mode: 'through' | 'enter',
    onProgress: (progress: number) => void,
) => {
    const report = useEffectEvent(onProgress);

    useEffect(() => {
        const scene = ref.current;
        if (!scene) return;

        const scroller = scene.closest('main') ?? document.documentElement;
        let frame = 0;

        const measure = () => {
            frame = 0;
            const box = scene.getBoundingClientRect();
            const view = scroller.getBoundingClientRect();
            const height = scroller.clientHeight;

            if (mode === 'through') {
                report(clamp((view.top - box.top) / (box.height - height)));
                return;
            }

            const pageBelow =
                scroller.scrollHeight -
                scroller.scrollTop -
                (box.top - view.top);
            report(
                clamp(
                    (view.top + height - box.top) /
                        (Math.min(pageBelow, height) * 0.9),
                ),
            );
        };
        const schedule = () => {
            frame ||= requestAnimationFrame(measure);
        };

        measure();
        scroller.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);
        return () => {
            cancelAnimationFrame(frame);
            scroller.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', schedule);
        };
    }, [ref, mode]);
};
