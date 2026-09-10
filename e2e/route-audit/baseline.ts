/**
 * Routes the audit already knows are broken, and the queue row that owns each.
 *
 * Works like `tests/api_schema_baseline.py` on the backend: an audit that fails
 * on everything found on day one gets switched off within a week, so what is
 * known is written down, the gate refuses anything that is not, and an entry
 * that stops failing has to be deleted here.
 *
 * The key is `<visitor> <pattern>`, because a page can be healthy for the owner
 * and broken for the office, and those are two different defects.
 *
 * **Entries are removed, never added, without a queue row in the value.**
 */
export const KNOWN_ROUTE_FAILURES: Record<string, string> = {
  "instructor /szkoly/[slug]/kursanci/[courseuuid]": "QA-61: nagłówków h1: 0",
  "instructor /szkoly/[slug]/kursanci/[courseuuid]/dokumentacja/wydruk": "QA-61: nagłówków h1: 0",
  "instructor /szkoly/[slug]/kursanci/[courseuuid]/umowa": "QA-61: nagłówków h1: 0",
  "instructor /szkoly/[slug]/kursanci/[courseuuid]/zaswiadczenie": "QA-61: nagłówków h1: 0",
  "instructor /szkoly/[slug]/kursanci/eksport": "QA-61: nagłówków h1: 2",
  "instructor /szkoly/[slug]/kursanci/oczekujacy": "QA-61: nagłówków h1: 0",
  "instructor /szkoly/[slug]/kursanci/oczekujacy/instruktorzy/[instructoruuid]": "QA-61: nagłówków h1: 0",
  "instructor /szkoly/[slug]/pracownicy": "QA-61: nagłówków h1: 0",
  "instructor /szkoly/[slug]/pracownicy/[staffuuid]": "QA-61: nagłówków h1: 0",
  "instructor /szkoly/[slug]/pracownicy/obciazenie": "QA-61: nagłówków h1: 0",
  "instructor /szkoly/[slug]/pracownicy/oczekujacy": "QA-61: nagłówków h1: 0",
  "instructor /szkoly/[slug]/szkola": "QA-61: nagłówków h1: 0",
  "instructor /szkoly/[slug]/szkola/dodatkowa-dostepnosc": "QA-61: nagłówków h1: 0",
  "instructor /szkoly/[slug]/szkola/godziny-pracy": "QA-61: nagłówków h1: 0",
  "instructor /szkoly/[slug]/szkola/kalendarz": "QA-61: nagłówków h1: 0",
  "instructor /szkoly/[slug]/szkola/urlopy": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/analityka": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/kursanci/[courseuuid]": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/kursanci/[courseuuid]/dokumentacja/wydruk": "QA-61: nagłówków h1: 2",
  "office /szkoly/[slug]/kursanci/[courseuuid]/egzamin/[examuuid]": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/kursanci/[courseuuid]/harmonogram-teorii": "QA-61: nagłówków h1: 2",
  "office /szkoly/[slug]/kursanci/[courseuuid]/umowa": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/kursanci/[courseuuid]/zaswiadczenie": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/kursanci/eksport": "QA-61: nagłówków h1: 2",
  "office /szkoly/[slug]/kursanci/oczekujacy": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/kursanci/oczekujacy/instruktorzy/[instructoruuid]": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/operacje": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/operacje/kolejka": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/operacje/ksiazka-ewidencji": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/operacje/pierwsza-jazda": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/operacje/propozycje": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/operacje/rozliczenia": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/operacje/skrzynka": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/operacje/zadania": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/operacje/zapytania": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/operacje/zgloszenia": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/opinie": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/opinie/zdawalnosc": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/pracownicy/oczekujacy": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/szkola": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/szkola/dodatkowa-dostepnosc": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/szkola/godziny-pracy": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/szkola/kalendarz": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/szkola/moj-grafik": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/szkola/urlopy": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/wiadomosci": "QA-61: nagłówków h1: 0",
  "office /szkoly/[slug]/wiadomosci/[enrollmentUuid]": "QA-61: nagłówków h1: 0",
  "owner /szkoly/[slug]/kursanci/[courseuuid]": "QA-61: nagłówków h1: 0",
  "owner /szkoly/[slug]/kursanci/[courseuuid]/dokumentacja/wydruk": "QA-61: nagłówków h1: 2",
  "owner /szkoly/[slug]/kursanci/[courseuuid]/harmonogram-teorii": "QA-61: nagłówków h1: 2",
  "owner /szkoly/[slug]/kursanci/[courseuuid]/zaswiadczenie": "QA-61: nagłówków h1: 0",
  "owner /szkoly/[slug]/kursanci/eksport": "QA-61: nagłówków h1: 2",
  "owner /szkoly/[slug]/kursanci/oczekujacy/instruktorzy/[instructoruuid]": "QA-62: nagłówków h1: 0; konsola: Error: An error occurred in the Server Components render. The specific message is omitted in production builds to avoid leaking sensitive details. A digest property is included on this error instance which may provide additional details about the nature of the error.",
  "owner /szkoly/[slug]/szkola": "QA-61: nagłówków h1: 0",
  "owner /szkoly/[slug]/szkola/dodatkowa-dostepnosc": "QA-61: nagłówków h1: 0",
  "owner /szkoly/[slug]/szkola/urlopy": "QA-61: nagłówków h1: 0",
  "student /platnosci/operacje": "QA-61: nagłówków h1: 0",
  "student /platnosci/reklamacje": "QA-61: nagłówków h1: 0",
};

export const failureKey = (visitor: string, pattern: string) => `${visitor} ${pattern}`;
