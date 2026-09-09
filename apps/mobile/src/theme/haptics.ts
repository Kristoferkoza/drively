import * as Haptics from 'expo-haptics';

export type FeedbackKind = 'confirm' | 'reject';

// Semantic feedback, so a screen names what happened rather than how strong the buzz
// should be, and haptics never carry a message alone. Failures are swallowed: a
// device without a motor must not turn a completed payment into a crash.
export async function feedback(kind: FeedbackKind): Promise<void> {
    try {
        return await Haptics.notificationAsync(
            kind === 'confirm'
                ? Haptics.NotificationFeedbackType.Success
                : Haptics.NotificationFeedbackType.Error,
        );
    } catch {
        // Nothing depends on this succeeding.
    }
}
