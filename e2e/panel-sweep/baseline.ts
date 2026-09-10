/**
 * Panel findings the sweep already knows about, and the queue row that owns each.
 *
 * Same contract as `route-audit/baseline.ts`: what is known is written down, the
 * gate refuses anything that is not, and an entry that stops failing has to be
 * deleted here.
 *
 * The key is `<visitor> <pattern>`, because the office and the owner see
 * different controls on the same address. The contrast sweep prefixes the theme,
 * because a colour that fails in the dark can be fine in the light.
 *
 * **Entries are removed, never added, without a queue row in the value.**
 */
export const KNOWN_PANEL_FINDINGS: Record<string, string> = {
  // QA-63: controls a thumb has to hit are drawn at desktop size on a phone.
  "owner /szkoly/[slug]/lekcje/kalendarz": "QA-63 section toggles 28 px tall",
  "owner /szkoly/[slug]/pracownicy": "QA-63 permission popover button 16x16",
  "office /szkoly/[slug]/pracownicy": "QA-63 permission popover button 16x16",
  "owner /szkoly/[slug]/pracownicy/[staffuuid]": "QA-63 permission segmented control 26 px tall",
  "owner /szkoly/[slug]/szkola/kalendarz": "QA-63 section toggle 28 px tall",
  "owner /szkoly/[slug]/szkola/organizacja": "QA-63 join-code switch row 21 px tall",
  "office /szkoly/[slug]/szkola/organizacja": "QA-63 join-code switch row 21 px tall",
  "owner /szkoly/[slug]/szkola/preferencje": "QA-63 school-active switch row 26 px tall",
  "office /szkoly/[slug]/szkola/preferencje": "QA-63 school-active switch row 26 px tall",

  // QA-64: links that fill a list row are wide enough and far too short.
  "owner /szkoly/[slug]/analityka": "QA-64 funnel stage links 21 px tall",
  "owner /szkoly/[slug]/operacje": "QA-64 name and phone links 18-21 px tall",
  "owner /szkoly/[slug]/operacje/kolejka": "QA-64 name and phone links 18-21 px tall",
  "owner /szkoly/[slug]/operacje/pierwsza-jazda": "QA-64 name and phone links 18-21 px tall",
  "owner /szkoly/[slug]/operacje/propozycje": "QA-64 name and phone links 18-21 px tall",

  // QA-66: the office reaches a not-found page, so what is measured here is that
  // page rather than the calendar. The entry goes when the office can open it.
  "office /szkoly/[slug]/lekcje/kalendarz": "QA-66 office lands on the not-found page",

  // QA-68: the same controls and row links, on the screens the instructor and
  // the learner work from.
  "instructor /szkoly/[slug]/analityka": "QA-68 funnel stage links 21 px tall",
  "instructor /szkoly/[slug]/lekcje/kalendarz": "QA-68 section toggles 28 px tall",
  "instructor /szkoly/[slug]/operacje/rozliczenia": "QA-68 name and phone links 18-21 px tall",
  "instructor /szkoly/[slug]/szkola/organizacja": "QA-68 join-code switch row 21 px tall",
  "instructor /szkoly/[slug]/szkola/preferencje": "QA-68 school-active switch row 26 px tall",
  "student /kalendarz": "QA-68 section toggles 28 px tall",
  "student /moje-kursy/[uuid]/jazdy": "QA-68 section toggles 28 px tall",
  "student /profil/dane": "QA-68 support mail link 17 px tall",
  "student /profil/powiazania": "QA-68 role cards 37 px and course links 22 px tall",
  "student /strona-glowna": "QA-68 school panel link 21 px tall",
  "student /zgody": "QA-68 school panel link 21 px tall",

  // QA-70: the audit has no exam and no theory session inside the instructor's
  // own scope, so these two answer "nie znaleziono" and stay unmeasured.
  "instructor /szkoly/[slug]/kursanci/[courseuuid]/egzamin/[examuuid]":
    "QA-70 no exam within the instructor's scope",
  "instructor /szkoly/[slug]/kursanci/teoria/[sessionuuid]":
    "QA-70 no theory session within the instructor's scope",

  // QA-65: muted and destructive text at `text-xs` loses contrast in the dark.
  "dark owner /szkoly/[slug]/analityka": "QA-65 text-destructive on the stage card",
  "dark owner /szkoly/[slug]/kursanci/[courseuuid]/egzamin/[examuuid]":
    "QA-65 text-muted-foreground on the exam sheet",
  "dark office /szkoly/[slug]/kursanci/[courseuuid]/egzamin/[examuuid]":
    "QA-65 text-muted-foreground on the exam sheet",

  // QA-69: contrast on the screens the instructor and the learner work from.
  "dark instructor /szkoly/[slug]/analityka": "QA-69 text-destructive on the stage card",
  "light student /moje-kursy/[uuid]/egzaminy": "QA-69 exam status badge",
  "light student /moje-kursy/[uuid]/wiadomosci": "QA-69 message timestamp at opacity 70",
  "dark student /moje-kursy/[uuid]/wiadomosci": "QA-69 message timestamp at opacity 70",
};

export const findingKey = (visitor: string, pattern: string) => `${visitor} ${pattern}`;
