import * as Haptics from 'expo-haptics';

export type FeedbackKind = 'select' | 'confirm' | 'reject' | 'press';

/**
 * Semantic feedback, so a screen names what happened rather than how strong the
 * buzz should be. The OS decides how that feels on this particular device.
 *
 * Haptics reinforce a message and never carry one on their own, the same rule
 * `DESIGN.md` §5 applies to colour: removing the buzz must not remove meaning.
 *
 * Failures are swallowed on purpose. A device without a motor, or an OS that
 * refuses, must not turn a completed payment into a crash.
 */
export async function feedback(kind: FeedbackKind): Promise<void> {
    try {
        if (kind === 'select') return await Haptics.selectionAsync();
        if (kind === 'press')
            return await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        return await Haptics.notificationAsync(
            kind === 'confirm'
                ? Haptics.NotificationFeedbackType.Success
                : Haptics.NotificationFeedbackType.Error,
        );
    } catch {
        // Nothing depends on this succeeding.
    }
}
