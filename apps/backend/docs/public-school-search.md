# Public school search

Public school search powers the `/wyszukiwarka/szkoly` dashboard page. The frontend calls the backend endpoint through the server-side `getDrivingSchools` helper.

## Backend endpoint

`GET /api/v1/schools/search/` returns only active driving schools that have at least one active course offer accepting enrollments.

Supported query params:

- `kategoria` / `category` - filters schools to active offers for a license category code.
- `nazwa` / `query` / `q` - searches by school name, description, city or street.
- `miasto` / `city` - filters by city.
- `latitude` and `longitude` - user location used to calculate distance to schools with saved coordinates.
- `radiusKm` - optional maximum distance from `latitude`/`longitude`; ignored when coordinates are missing or invalid.
- `cenaOd` / `cenaDo` - course price range. A school remains visible only when at least one active offer matches the selected range.
- `raty=true` - keeps only schools with at least one matching offer that supports installments.
- `minOcena` - minimum school rating, from `0` to `5`.
- `minZdawalnosc` - minimum computed practical WORD pass rate, from `0` to `100`.
- `minGodzinPraktyki` - minimum number of practical course hours on a matching offer.
- `tylkoZweryfikowane=true` - keeps only registry-verified driving schools.
- `dostepneTeraz=true` - keeps only offers whose license-category requirements allow the authenticated student to start the course today.
- `trybKursu` / `courseMode` - filters to offers with an active public course variant, for example `STANDARD`, `WEEKEND`, `EXPRESS`, `INDIVIDUAL`, `EXTENDED`, `AUTOMATIC` or `PRACTICE_ONLY`. Sposób realizacji teorii jest osobną opcją oferty, a jazdy doszkalające są dodatkami ilościowymi, nie trybem kursu.
- `sortowanie` / `sort` - `rating`, `price`, `pass_rate` or `distance`; distance sorting requires valid coordinates and defaults back to rating otherwise.
- `limit` - number of rows returned for the current page; defaults to `10`.
- `offset` - zero-based row offset; defaults to `0`.

The response keeps `totalCount` as the number of all matching schools before pagination and returns the current page in `items`. This lets the frontend render stable pagination controls while fetching only the visible rows. Course-level filters narrow the prefetched `courses` array to matching offers, so cards can display the price, installment, practice-hour and course-variant data that made a school match. When coordinates are provided, schools without saved latitude/longitude are excluded from distance-based results. Each returned school includes `location` with `latitude`, `longitude` and `googleMapsUrl` when precise coordinates are available. `distanceKm` is returned only for location-based searches.

Public review lists use `GET /api/v1/schools/public/{school_uuid}/reviews/`. The endpoint returns only `PUBLIC` reviews, supports `rating`/`ocena`, `category`/`kategoria`, `search`/`szukaj`, `sortBy`/`sortowanie`, `limit` and `offset`, and includes rating/category summary counts for public charts.

Public school detail responses use `GET /api/v1/schools/public/{school_uuid}/`. Each active course offer includes a `requirements` object calculated for the authenticated user when the request contains a valid session. The frontend uses that object to keep unavailable offers visible while disabling category switches and checkout entry points for categories the student cannot start yet. The response also includes `standaloneServices`, czyli aktywne `SchoolService` dostępne jako osobny zakup, z dodatnią ceną i progami rabatowymi dla kontekstu standalone. Dla zalogowanego kursanta tej szkoły usługa może dodatkowo zawierać `usesStudentPricing=true`, `studentPrice` i `studentDiscountRules`, jeżeli cena dodatku kursowego jest dodatnia. Darmowe benefity kursu nie zmieniają ceny osobnego zakupu. Frontend może z tych pozycji zbudować jeden koszyk usług szkoły i wysłać go do checkoutu jako `schoolServiceItems`.

Course offer detail responses use `GET /api/v1/schools/course-offers/{course_uuid}/` and include `theoryOptions` oraz `serviceAddons`. `theoryOptions` opisuje sposoby realizacji teorii (`ONLINE`, `ON_SITE`, `NONE`) wraz z ewentualną dopłatą albo rabatem `priceDelta`, dzięki czemu teoria nie jest już powielana jako wariant kursu. Kontrakt wariantów kursu nie zawiera `E_LEARNING`; realny seed zapisuje standardowy wybór sposobu teorii bezpośrednio w `theoryOptions`, a odrębne pakiety cenowe pozostają zwykłymi wariantami bez starego typu. `serviceAddons` to aktywne katalogowe usługi szkoły dostępne jako dodatki do kursu dla danej kategorii prawa jazdy. `serviceAddons` używa ceny i progów rabatowych dla kontekstu dodatku do kursu; cena może wynosić `0`, gdy szkoła dodaje świadczenie przy zakupie kursu bez dopłaty. Checkout kursu wysyła wyłącznie katalogowe dodatki w `selectedServiceAddons`; stare pole `courseExtras` nie jest już częścią kontraktu API.

`POST /api/v1/schools/course-offers/{course_uuid}/enroll/` repeats the same eligibility validation on the backend. If the student bypasses the UI and tries to enroll into an unavailable category, the endpoint returns `400` with a user-facing reason such as the earliest allowed course start date, missing birth date, or required existing license category. Catalog service add-ons are selected with `selectedServiceAddons` in the `{uuid, quantity}` shape. The backend validates availability, course category, allowed minimum and maximum quantity ranges, applies quantity discount rules and stores a price snapshot on the enrollment and checkout order lines.

## Backend organization

`apps/schools/api/public_search.py` is the HTTP layer for public school search. Keep request pagination, object lookup and response serialization there. Search parsing, course and school filters, location radius filtering, sorting, public review filters and review summaries live in `apps/schools/selectors/public_search/`. This keeps the public endpoint thin and makes future search rules testable without growing the API module again.

## Frontend contract

The school search page stores pagination in the URL as `page` and `pageSize`. Server-side search params are converted to backend-friendly `limit` and `offset` before calling `/api/v1/schools/search/`.

Changing filters resets `page` to the first page so the user does not stay on an out-of-range page after narrowing the result set.

## Demo search seed

The `seed_school_course_offers` command seeds a Warsaw-only public search
dataset based on researched real schools only. Fictional Warsaw schools were
removed from the default seed, so local demo data no longer mixes real offers
with `.test` schools created only for edge cases. The current real-school set
includes Autowera, TARVO, Auto Kurs, Zielona Auto Szkoła, OSK ALEJA,
OSK Bulwar, Vistula Driving School, OSK Dobry Bieg, OSK Topola,
Moto Start Warszawa, Szkoła Jazdy Model, Szkoła Nauki Jazdy SKILL,
Nauka Jazdy KLON, NOSK and Auto-Top. The command also removes deprecated seeded regional schools and old
fictional Warsaw schools when it is run without `--reset`, so local search
results do not keep stale Pruszków/Piaseczno/Marki-style records or archived
fictional demo profiles.

Real schools can be seeded in two data-completeness levels:

- full/partial offer profile - the school has at least one confirmed public
  course offer and can appear in `/api/v1/schools/search/`, because that endpoint
  returns only active schools with active offers accepting enrollments;
- profile-only - the school has confirmed profile data, but no confirmed price
  list yet, so it is present in the seed for future enrichment while remaining
  absent from public search results.

TARVO is seeded with category B, A, A2, A1 and AM offers from its official pages, including manual and automatic category B variants, theory options for stationary/remote delivery, refresher lesson extras, the `Wróć do jazdy` package, automatic exam-car rental and confirmed Suzuki Swift, Hyundai i20, Toyota Aygo X, Skoda Fabia, Yamaha MT-07 ABS, Honda/KTM 125 and scooter/moped fleet entries. Multi-location support and non-course products such as motorcycle rental remain in `docs/backlog/real-school-tarvo.md`.

Auto Kurs is seeded with category A1, A2, A, B, B+E, C, C+E and D offers plus standalone/course-addon refresher lessons with 10-hour discount thresholds for each confirmed category.

Zielona Auto Szkoła is seeded with category B offers and a paid medical-exam service available both during course checkout and as a standalone school service.

OSK ALEJA is seeded with category B offers plus refresher lessons, paid medical exam and free course materials exposed as a course addon with price `0`.

OSK Bulwar is seeded as a category B school with Polish and English course variants, two-hour minimum refresher lessons with 10-hour package thresholds, stationary-theory surcharge, medical exam and automatic exam-car rental.

Vistula Driving School is seeded as an English-focused category B school with manual, automatic, express and convenient variants, plus medical exam, exam-car rental, guaranteed evening/weekend lessons as a course addon and quantity-based refresher lessons available standalone.

OSK Dobry Bieg is seeded as a category B school with online, stationary, manual, automatic, extended, VIP and night-driving variants, plus the standalone `Powrót za kółko B` package represented as 10 driving-hour balance units.

OSK Topola is seeded as a category B school with manual, automatic, express, individual, extended, practice-only and B1-based variants. Confirmed Hyundai i20 and Toyota AYGO X vehicles are included, while refresher lesson pricing, exam-car rental and medical exam pricing remain in `docs/backlog/real-school-osk-lambo.md` until the public source confirms prices.

Moto Start Warszawa is seeded with category B and A offers from the provided price list, including student, automatic and English-language B variants, online theory options and quantity-based refresher lesson extras. Fleet data remains in `docs/backlog/real-school-moto-start.md` until official vehicle models are confirmed.

Szkoła Jazdy Model is seeded with category B, A and A2 offers from the provided Śródmieście price list, including stationary/online theory choices, automatic B, lower-category transition variants and confirmed Suzuki Swift, Toyota Yaris, Opel Mokka and Yamaha MT-07 vehicles. Further reduction of online/live/e-learning pricing differences into separate theory options, service prices, payment schedules, 0% installments and conditional discounts remain in `docs/backlog/real-school-model.md`.

Szkoła Nauki Jazdy SKILL is seeded as a profile-only real school with confirmed mapped address, phone number and opening hours. Offers, extras and fleet remain in `docs/backlog/real-school-skill.md` until an official price list and vehicle data are confirmed.

Nauka Jazdy KLON is seeded as a profile-only real school with confirmed mapped Fortowa location, phone number and public-profile category signals for A, B, B+E and refresher training. Offers, extras, fleet, email and website remain in `docs/backlog/real-school-mdk.md` until an official price list and source data are confirmed.

NOSK is seeded as a profile-only real school with confirmed mapped Białołęka address, phone number, opening hours and public-profile category signals for A and B. Offers, extras, fleet, email and website remain in `docs/backlog/real-school-bosk.md` until an official price list and source data are confirmed.

Auto-Top is seeded with category AM, A, A1, A2, B, B1, B+E and C offers from the provided price list, including automatic B, lower-category transitions and confirmed training vehicles. Public exam fees, service-level refresher lesson prices, exam-car rental products and the cross-category `A i B` bundle remain in `docs/backlog/real-school-auto-top.md`.

The large static dataset lives in `apps/common/demo_seed/`: real school profiles
in `school_profiles/real_warsaw.py`, reusable offer and extra helpers in
`course_offers.py`, fleet helpers in `vehicles.py` and public-search review
templates in `reviews.py`. The management command is now a thin orchestration
layer; reusable database writes live in `apps/schools/services/seed_course_offers.py`
so the seed can grow without turning the command into another data file.

Public-search seed data can still include generated review fixtures and practical
WORD exam attempts derived from aggregate source signals, because the public UI
needs pagination, rating distribution and pass-rate scenarios. `seed_demo_data`
no longer creates separate fictional staff schools, synthetic instructors,
additional school reviews or additional WORD pass-rate history for the managed
real school. Technical edge cases such as inactive schools, hidden reviews,
unusual categories or pass-rate sorting should be created in focused tests or
factories instead of being part of fictional default staff-school data.

Run it locally with:

```powershell
podman compose exec backend python manage.py seed_school_course_offers --reset
```

The reset path also removes operational records tied to seeded school services, including demo `SchoolServiceOrder`, `DrivingHourBalance` and generated lessons, before deleting seeded schools. This keeps repeated local seed refreshes safe after testing standalone service purchases.

## Practical WORD pass rate

Public school search and detail responses expose only the computed pass-rate percentage. The public API never exposes individual course exam attempts. The percentage is calculated from practical WORD `CourseExam` rows with final `PASSED` / `FAILED` statuses; scheduled and cancelled terms are excluded.

## Wybór wariantu i realizacji teorii przy zapisie

Zapisy na kurs przyjmują opcjonalne pola `selectedVariantUuid` oraz `selectedTheoryMode`. Wariant opisuje zakres i tempo kursu, np. standardowy, przyspieszony, rozszerzony albo tylko praktyka. Sposób realizacji teorii jest oddzielną decyzją użytkownika i pochodzi z `SchoolCourseTheoryOption` (`ONLINE`, `ON_SITE`, `NONE`). Jeżeli wybrany wariant ma `theory_hours=0`, backend automatycznie zapisuje `NONE` i odrzuca próby wybrania teorii zdalnej lub stacjonarnej. Jeżeli wariant ma teorię, `NONE` jest niedostępne. `price_delta` opcji teorii jest doliczany do ceny wariantu/oferty i trafia do `courseBaseAmount` oraz metadanych checkoutu jako `theoryOption`. Bez wskazanego wariantu używany jest domyślny aktywny wariant oferty, a bez wskazanego trybu teorii domyślna aktywna opcja teorii oferty.

Dla kategorii B+E aplikacja pozwala rozpocząć szkolenie bez wcześniejszego zapisania posiadanej kat. B w profilu użytkownika. Kat. B pozostaje wymagana przed uzyskaniem uprawnień, ale nie blokuje samego zapisu na kurs w Drively.
