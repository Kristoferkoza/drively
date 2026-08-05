#!/usr/bin/env node
import {
  backendChannels,
  offeredChannels,
  validateChannelParity,
} from "./validate-notification-channel-parity.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const BACKEND = `
class UserNotificationType(models.TextChoices):
    LESSON_REMINDER = "lesson_reminder", "Przypomnienie"


class UserNotificationDeliveryChannel(models.TextChoices):
    """Channels supported by the notification delivery pipeline."""

    PLATFORM = "platform", "Platforma"
    EMAIL = "email", "E-mail"
    SMS = "sms", "SMS"
    PUSH = "push", "Push"


class UserNotificationDeliveryStatus(models.TextChoices):
    PENDING = "pending", "Oczekuje"
`;

// Web annotates the constant, so the first bracket after the name belongs to the
// type. Keeping that in the fixture is the point: anchoring on the name instead
// of the `=` read an empty array here and the validator passed on nothing.
const web = (keys) => `
export const CHANNEL_ROWS: ToggleRowConfig[] = [
${keys.map((key) => `    { id: '${key}-notif', key: '${key}', title: 'X', description: 'Y' },`).join("\n")}
];

export const TYPE_ROWS: ToggleRowConfig[] = [
    { id: 'lesson-reminders', key: 'lessonReminders', title: 'Z', description: 'W' },
];
`;

const mobile = (keys) => `
export const NOTIFICATION_CHANNELS: NotificationChannel[] = [
${keys.map((key) => `    { key: '${key}', label: 'X', description: 'Y' },`).join("\n")}
];
`;

const run = (webKeys, mobileKeys) =>
  validateChannelParity({
    read: (relative) => {
      if (relative.includes("notifications.py")) return BACKEND;
      if (relative.includes("apps/web")) return web(webKeys);
      return mobile(mobileKeys);
    },
  });

check("reads the value array, not the type annotation", offeredChannels(web(["email"]), "CHANNEL_ROWS", "web").join() === "email");
check("stops at the first array and ignores the next constant", offeredChannels(web(["email"]), "CHANNEL_ROWS", "web").length === 1);
check("reads the delivery channels the backend declares", backendChannels(BACKEND).join() === "platform,email,sms,push");

let result = run(["email"], ["email"]);
check("passes when both screens offer the same channel", result.errors.length === 0, result.errors.join("; "));

// The defect this row exists for: web dropped push and SMS, mobile kept them.
result = run(["email"], ["email", "push", "sms"]);
check("catches a channel only mobile offers", result.errors.length === 2, result.errors.join("; "));
check(
  "names the channel rather than counting rows",
  result.errors.some((e) => e.includes('"push"')) && result.errors.some((e) => e.includes('"sms"')),
  result.errors.join("; "),
);

result = run(["email", "sms"], ["email"]);
check("catches the drift in the other direction too", result.errors.length === 1 && result.errors[0].includes('"sms"'), result.errors.join("; "));

// Parity without correctness: both screens agreeing on something the pipeline
// has never heard of is still a promise nobody can keep.
result = run(["email", "carrier_pigeon"], ["email", "carrier_pigeon"]);
check(
  "rejects a channel the backend does not deliver at all",
  result.errors.length === 1 && result.errors[0].includes("carrier_pigeon"),
  result.errors.join("; "),
);

// A pattern that stops matching must fail loudly, never pass on nothing.
let threw = false;
try {
  offeredChannels("export const CHANNEL_ROWS: ToggleRowConfig[] = [];", "CHANNEL_ROWS", "web");
} catch {
  threw = true;
}
check("refuses to pass on an empty list instead of reporting no drift", threw);

threw = false;
try {
  backendChannels("class Something: pass");
} catch {
  threw = true;
}
check("refuses to run without the backend enum", threw);

process.exit(failed === 0 ? 0 : 1);
