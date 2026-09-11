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
  // page rather than the calendar. The entry goes when the office can open it.

  // the learner work from.

  // QA-68: the same row links, on the screens the learner works from. The
  // instructor's two went with the panel links they shared components with.
  "student /profil/dane": "QA-68 support mail link 17 px tall",
  "student /profil/powiazania":
    "QA-68 role cards 37 px and course links 22 px tall",
  "student /strona-glowna": "QA-68 school panel link 21 px tall",
  "student /zgody": "QA-68 school panel link 21 px tall",

  // QA-71: the public header and footer are the same on every one of these, so
  // the entry names the chrome even where the page adds problems of its own.
  "anonymous /": "QA-71 header and footer chrome under 44 px",
  "anonymous /dla-szkol-jazdy": "QA-71 header and footer chrome under 44 px",
  "anonymous /egzamin-teoretyczny":
    "QA-71 header and footer chrome under 44 px",
  "anonymous /egzamin-teoretyczny/start":
    "QA-71 header and footer chrome under 44 px",
  "anonymous /limit-zapytan": "QA-71 header and footer chrome under 44 px",
  "anonymous /potwierdz-email/[uid]/[token]":
    "QA-71 header and footer chrome under 44 px",
  "anonymous /sprawdz-email": "QA-71 header and footer chrome under 44 px",

  // QA-72: the in-page contents of a legal document, 34 px per entry.
  "anonymous /licencje": "QA-72 document section links 34 px tall",
  "anonymous /polityka-prywatnosci": "QA-72 document section links 34 px tall",
  "anonymous /polityka-zwrotow": "QA-72 document section links 34 px tall",
  "anonymous /regulamin": "QA-72 document section links 34 px tall",
  "anonymous /usuniecie-konta": "QA-72 document section links 34 px tall",
  "anonymous /warunki-kursu": "QA-72 document section links 34 px tall",

  // QA-73: the controls of a form a stranger fills in.
  "anonymous /logowanie":
    "QA-73 password reveal 36 px wide, social button 40 px tall",
  "anonymous /rejestracja":
    "QA-73 consent links and helper links 19-24 px tall",
  "anonymous /reset-hasla/[uid]/[token]": "QA-73 password reveal 36 px wide",
  "anonymous /zaproszenie/[uid]/[token]": "QA-73 password reveal 36 px wide",
  "anonymous /zapomnialem-hasla": "QA-73 helper links 19 px tall",

  // QA-69: contrast on the two screens the learner reads. The instructor's
  // stage card went with the red text token the panel now shares.
  "light student /moje-kursy/[uuid]/egzaminy": "QA-69 exam status badge",
  "light student /moje-kursy/[uuid]/wiadomosci":
    "QA-69 message timestamp at opacity 70",
  "dark student /moje-kursy/[uuid]/wiadomosci":
    "QA-69 message timestamp at opacity 70",
  // QA-78: the instructor queue, reachable since the seed started producing
  // learners who are waiting for somebody in particular.
  "owner /szkoly/[slug]/kursanci/oczekujacy":
    "QA-78 learner name links 19 px tall",
  "owner /szkoly/[slug]/kursanci/oczekujacy/instruktorzy/[instructoruuid]":
    "QA-78 learner name links 19 px tall",
  // QA-70: the audit has no exam inside the instructor's own scope, so this
  // one answers "nie znaleziono" and stays unmeasured. The theory class next
  // to it went when the seed started producing one.
  "instructor /szkoly/[slug]/kursanci/[courseuuid]/egzamin/[examuuid]":
    "QA-70 no exam within the instructor's scope",
};

export const findingKey = (visitor: string, pattern: string) =>
  `${visitor} ${pattern}`;
