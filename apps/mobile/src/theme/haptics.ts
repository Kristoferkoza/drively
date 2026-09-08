import * as Haptics from 'expo-haptics';

export type FeedbackKind = 'confirm' | 'reject';

// Semantic feedback, so a screen names what happened rather than how strong the
// buzz should be. Haptics reinforce a message and never carry one alone, the
// same rule DESIGN.md applies to colour, which is why there is no neutral "you
// tapped something" kind. Failures are swallowed: a device without a motor must
// not turn a completed payment into a crash.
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
