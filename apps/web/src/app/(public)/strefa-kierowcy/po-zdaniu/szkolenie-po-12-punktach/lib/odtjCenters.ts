// Where a driver in the probationary period can sit the practical hazard
// training (art. 91(6) and art. 94 of the Act on Vehicle Drivers).
//
// There is no central register. Art. 114 puts it with the voivode, so the source
// is sixteen separate registers in PDF, DOCX, XLS and one plain HTML table. Five
// voivodes do not publish theirs at all, which is not the same as having no
// centre, and the difference is the whole point of `OdtjRegisterStatus`.
//
// Read entry by entry, not by pattern: a struck-off centre is recorded as a
// sentence in the cell next to the name ("Wykreslenie decyzja Wojewody...") in
// most registers, and as a missing row number in others. `pdftotext -layout`
// reorders multi-line cells and hands a removal note to the wrong company, so
// these rows came out of `pdftotext -table`, a DOCX unpack, a BIFF8 parse and,
// for Kielce, a scan with no text layer at all.
//
// Coordinates are per locality, not per centre: we deliberately do not carry
// street addresses (they age fastest and nobody should drive out without
// calling), and two centres at one address would otherwise stack two markers on
// one point.

export type Voivodeship =
    | 'dolnoslaskie'
    | 'kujawsko-pomorskie'
    | 'lubelskie'
    | 'lubuskie'
    | 'lodzkie'
    | 'malopolskie'
    | 'mazowieckie'
    | 'opolskie'
    | 'podkarpackie'
    | 'podlaskie'
    | 'pomorskie'
    | 'slaskie'
    | 'swietokrzyskie'
    | 'warminsko-mazurskie'
    | 'wielkopolskie'
    | 'zachodniopomorskie';

export const VOIVODESHIP_NAMES: Record<Voivodeship, string> = {
    dolnoslaskie: 'dolnośląskie',
    'kujawsko-pomorskie': 'kujawsko-pomorskie',
    lubelskie: 'lubelskie',
    lubuskie: 'lubuskie',
    lodzkie: 'łódzkie',
    malopolskie: 'małopolskie',
    mazowieckie: 'mazowieckie',
    opolskie: 'opolskie',
    podkarpackie: 'podkarpackie',
    podlaskie: 'podlaskie',
    pomorskie: 'pomorskie',
    slaskie: 'śląskie',
    swietokrzyskie: 'świętokrzyskie',
    'warminsko-mazurskie': 'warmińsko-mazurskie',
    wielkopolskie: 'wielkopolskie',
    zachodniopomorskie: 'zachodniopomorskie',
};

/** A locality hosting at least one centre, with its map position. */
export interface OdtjTown {
    key: string;
    name: string;
    voivodeship: Voivodeship;
    /** Latitude and longitude, in that order, as Leaflet expects them. */
    position: [number, number];
}

export interface OdtjCenter {
    /** Number in the voivode's register, e.g. "001W". */
    registerNumber: string;
    name: string;
    townKey: string;
}

type OdtjRegisterStatus = 'PUBLISHED' | 'NOT_PUBLISHED';

export interface OdtjRegister {
    voivodeship: Voivodeship;
    status: OdtjRegisterStatus;
    /** The register page, not the file: the file is renamed on every update. */
    url: string;
    /**
     * The date the office states in the register itself. Null when the office
     * publishes no date at all, in which case we say so rather than substitute
     * the file's modification date, which says nothing about when anybody
     * checked the contents.
     */
    asOf: string | null;
}

export const ODTJ_TOWNS: OdtjTown[] = [
    {
        key: 'wroclaw',
        name: 'Wrocław',
        voivodeship: 'dolnoslaskie',
        position: [51.1263, 16.9782],
    },
    {
        key: 'osla',
        name: 'Osła (gmina Gromadka)',
        voivodeship: 'dolnoslaskie',
        position: [51.3206, 15.7532],
    },
    {
        key: 'boleslawiec',
        name: 'Bolesławiec',
        voivodeship: 'dolnoslaskie',
        position: [51.2622, 15.555],
    },
    {
        key: 'legnica',
        name: 'Legnica',
        voivodeship: 'dolnoslaskie',
        position: [51.2048, 16.1747],
    },
    {
        key: 'torun',
        name: 'Toruń',
        voivodeship: 'kujawsko-pomorskie',
        position: [53.0145, 18.5966],
    },
    {
        key: 'bydgoszcz',
        name: 'Bydgoszcz',
        voivodeship: 'kujawsko-pomorskie',
        position: [53.122, 18.0003],
    },
    {
        key: 'ulez',
        name: 'Ułęż',
        voivodeship: 'lubelskie',
        position: [51.5925, 22.1126],
    },
    {
        key: 'lublin',
        name: 'Lublin',
        voivodeship: 'lubelskie',
        position: [51.2506, 22.5701],
    },
    {
        key: 'tomaszowo',
        name: 'Tomaszowo (gmina Żagań)',
        voivodeship: 'lubuskie',
        position: [51.6216, 15.397],
    },
    {
        key: 'krakow',
        name: 'Kraków',
        voivodeship: 'malopolskie',
        position: [50.0469, 19.9972],
    },
    {
        key: 'warszawa',
        name: 'Warszawa',
        voivodeship: 'mazowieckie',
        position: [52.232, 21.0067],
    },
    {
        key: 'bielice',
        name: 'Bielice (gmina Sochaczew)',
        voivodeship: 'mazowieckie',
        position: [52.1779, 20.2806],
    },
    {
        key: 'lugi-retki',
        name: 'Ługi Rętki (gmina Zbuczyn)',
        voivodeship: 'mazowieckie',
        position: [52.1197, 22.3807],
    },
    {
        key: 'stare-kosiny',
        name: 'Stare Kosiny (gmina Wiśniewo)',
        voivodeship: 'mazowieckie',
        position: [53.033, 20.3295],
    },
    {
        key: 'slabomierz',
        name: 'Słabomierz (gmina Radziejowice)',
        voivodeship: 'mazowieckie',
        position: [52.0053, 20.502],
    },
    {
        key: 'nowy-dwor-mazowiecki',
        name: 'Nowy Dwór Mazowiecki',
        voivodeship: 'mazowieckie',
        position: [52.4307, 20.7155],
    },
    {
        key: 'czerwienica',
        name: 'Czerwienica (gmina Jastrząb)',
        voivodeship: 'mazowieckie',
        position: [51.2677, 20.9287],
    },
    {
        key: 'polska-nowa-wies',
        name: 'Polska Nowa Wieś',
        voivodeship: 'opolskie',
        position: [50.641, 17.7934],
    },
    {
        key: 'kamien-slaski',
        name: 'Kamień Śląski',
        voivodeship: 'opolskie',
        position: [50.5388, 18.0767],
    },
    {
        key: 'pszczolki',
        name: 'Pszczółki',
        voivodeship: 'pomorskie',
        position: [54.1735, 18.696],
    },
    {
        key: 'jaworzno',
        name: 'Jaworzno',
        voivodeship: 'slaskie',
        position: [50.2034, 19.2722],
    },
    {
        key: 'sudol',
        name: 'Sudół (gmina Jędrzejów)',
        voivodeship: 'swietokrzyskie',
        position: [50.657, 20.2576],
    },
    {
        key: 'cminsk',
        name: 'Ćmińsk (gmina Miedziana Góra)',
        voivodeship: 'swietokrzyskie',
        position: [50.9844, 20.5406],
    },
    {
        key: 'bednary',
        name: 'Bednary (gmina Pobiedziska)',
        voivodeship: 'wielkopolskie',
        position: [52.5282, 17.2117],
    },
    {
        key: 'poznan',
        name: 'Poznań',
        voivodeship: 'wielkopolskie',
        position: [52.4007, 16.9197],
    },
    {
        key: 'miedzychod-dolsk',
        name: 'Międzychód (gmina Dolsk)',
        voivodeship: 'wielkopolskie',
        position: [52.0274, 17.0288],
    },
    {
        key: 'kalisz',
        name: 'Kalisz',
        voivodeship: 'wielkopolskie',
        position: [51.7473, 18.0795],
    },
];

export const ODTJ_CENTERS: OdtjCenter[] = [
    // dolnośląskie
    {
        registerNumber: '001D',
        name: 'Centrum Edukacyjne Violetta Bubnowska',
        townKey: 'wroclaw',
    },
    {
        registerNumber: '002D',
        name: 'Waldemar Humeniuk MOTORSFERA',
        townKey: 'wroclaw',
    },
    {
        registerNumber: '003D',
        name: 'ODTJ TOR RAKIETOWA Sp. z o.o.',
        townKey: 'osla',
    },
    {
        registerNumber: '004D',
        name: 'Klub Sportowy „PROF" Praca Rozwój Opieka Finansowanie',
        townKey: 'wroclaw',
    },
    {
        registerNumber: '005D',
        name: 'ODTJ Wrocław Andrzej Słowiński',
        townKey: 'wroclaw',
    },
    {
        registerNumber: '006D',
        name: 'Centrum Edukacyjne „TOR RAKIETOWA" Violetta Bubnowska',
        townKey: 'wroclaw',
    },
    {
        registerNumber: '007D',
        name: 'Ośrodek Kształcenia Kursowego „2xTAK" Mirosław Brzęczek',
        townKey: 'boleslawiec',
    },
    {
        registerNumber: '008D',
        name: 'Szkoła Jazdy „KURSANT" s.c. Grad, Świsulski',
        townKey: 'boleslawiec',
    },
    {
        registerNumber: '009D',
        name: 'ODTJ Wrocław Anna Pałęga',
        townKey: 'osla',
    },
    {
        registerNumber: '010D',
        name: 'ODTJ Wrocław Sp. z o.o.',
        townKey: 'osla',
    },
    {
        registerNumber: '011D',
        name: 'Wojewódzki Ośrodek Ruchu Drogowego w Legnicy',
        townKey: 'legnica',
    },
    {
        registerNumber: '012D',
        name: 'Andrzej Świsulski, wspólnik s.c. „KURSANT"',
        townKey: 'boleslawiec',
    },
    {
        registerNumber: '013D',
        name: 'Dolnośląski Ośrodek Ruchu Drogowego',
        townKey: 'legnica',
    },
    // kujawsko-pomorskie
    {
        registerNumber: '002C',
        name: 'Szkoła Jazdy „RAJDER" Sebastian Wesołowski',
        townKey: 'torun',
    },
    {
        registerNumber: '005C',
        name: 'Polski Związek Motorowy OZDG Sp. z o.o.',
        townKey: 'bydgoszcz',
    },
    {
        registerNumber: '006C',
        name: 'Motopark Toruń Wesołowski, Czynsz Spółka Jawna',
        townKey: 'torun',
    },
    {
        registerNumber: '007C',
        name: 'Ośrodek Szkolenia Kierowców „AUTOSTER" Dariusz Szwed',
        townKey: 'torun',
    },
    {
        registerNumber: '008C',
        name: 'Ośrodek Szkolenia Kierowców „AUTOSTER" Leszek Szwed',
        townKey: 'torun',
    },
    {
        registerNumber: '009C',
        name: 'Przedsiębiorstwo Usługowo-Handlowe Teresa Szwed',
        townKey: 'torun',
    },
    // lubelskie
    {
        registerNumber: '001L',
        name: 'Mariola Cąkała „Moto-Park"',
        townKey: 'ulez',
    },
    {
        registerNumber: '002L',
        name: 'Ośrodek Szkolenia Kierowców „KULKA" Spółka jawna',
        townKey: 'lublin',
    },
    {
        registerNumber: '003L',
        name: 'Wojewódzki Ośrodek Ruchu Drogowego w Lublinie',
        townKey: 'lublin',
    },
    {
        registerNumber: '004L',
        name: 'MOTO PARK Sp. z o.o.',
        townKey: 'ulez',
    },
    // lubuskie
    {
        registerNumber: '001F',
        name: 'Wojewódzki Ośrodek Ruchu Drogowego w Zielonej Górze',
        townKey: 'tomaszowo',
    },
    // małopolskie
    {
        registerNumber: '002K',
        name: 'MOTO PARK KRAKÓW Sp. z o.o.',
        townKey: 'krakow',
    },
    {
        registerNumber: '003K',
        name: 'ODTJ MOTO PARK KRAKÓW Sp. z o.o.',
        townKey: 'krakow',
    },
    // mazowieckie
    {
        registerNumber: '001W',
        name: 'NOWOCZESNA TECHNOLOGIA M+S Marcin Stuszewski',
        townKey: 'warszawa',
    },
    {
        registerNumber: '005W',
        name: 'Polski Związek Automobilowy',
        townKey: 'bielice',
    },
    {
        registerNumber: '009W',
        name: 'Ośrodek Szkolenia Kierowców „Wałowa" Sp. j.',
        townKey: 'lugi-retki',
    },
    {
        registerNumber: '012W',
        name: 'Ogólnopolskie Centrum Techniki Jazdy s.c.',
        townKey: 'stare-kosiny',
    },
    {
        registerNumber: '013W',
        name: 'Akademia Bezpiecznej Jazdy Tomasza Kuchara Sp. z o.o.',
        townKey: 'slabomierz',
    },
    {
        registerNumber: '014W',
        name: 'Tor Modlin Sp. z o.o.',
        townKey: 'nowy-dwor-mazowiecki',
    },
    {
        registerNumber: '015W',
        name: 'Automobilklub Polski Centrum Szkoleń Motorowych Sp. z o.o.',
        townKey: 'warszawa',
    },
    {
        registerNumber: '016W',
        name: 'CORSE Agencja Reklamowa s.c.',
        townKey: 'warszawa',
    },
    {
        registerNumber: '017W',
        name: 'ITS Michalczewski Sp. z o.o.',
        townKey: 'czerwienica',
    },
    {
        registerNumber: '018W',
        name: 'DRIVELAND Sp. z o.o.',
        townKey: 'slabomierz',
    },
    {
        registerNumber: '019W',
        name: 'SJS Spółka Akcyjna',
        townKey: 'warszawa',
    },
    // opolskie
    {
        registerNumber: '001O',
        name: 'Centrum Szkolenia Kierowców i Doskonalenia Techniki Jazdy „DELTA" Sp. z o.o. Sp. k.',
        townKey: 'polska-nowa-wies',
    },
    {
        registerNumber: '002O',
        name: 'AUTOMASTER Sp. z o.o.',
        townKey: 'kamien-slaski',
    },
    {
        registerNumber: '003O',
        name: 'MOTOR PROGRESS Sp. z o.o. Sp. k.',
        townKey: 'kamien-slaski',
    },
    {
        registerNumber: '004O',
        name: 'Silesia Ring Sp. z o.o. Sp. k.',
        townKey: 'kamien-slaski',
    },
    // pomorskie
    {
        registerNumber: '001G',
        name: 'Pomorski Ośrodek Ruchu Drogowego w Gdańsku',
        townKey: 'pszczolki',
    },
    // śląskie
    {
        registerNumber: '002S',
        name: 'GRUPA CARGO Sp. z o.o. Sp. k.',
        townKey: 'jaworzno',
    },
    // świętokrzyskie
    {
        registerNumber: '001T',
        name: 'Centrum Szkolenia Wielozawodowego „AUTOMIX" Wiesław Barański',
        townKey: 'sudol',
    },
    {
        registerNumber: '002T',
        name: 'SJS Spółka Akcyjna',
        townKey: 'cminsk',
    },
    // wielkopolskie
    {
        registerNumber: '001P',
        name: 'SOBIESŁAW ZASADA CENTRUM Sp. z o.o. spółka jawna',
        townKey: 'bednary',
    },
    {
        registerNumber: '002P',
        name: 'Stowarzyszenie Autoklub Poznański OCTAVIUS',
        townKey: 'poznan',
    },
    {
        registerNumber: '004P',
        name: 'SOBIESŁAW ZASADA CENTRUM Sp. z o.o.',
        townKey: 'bednary',
    },
    {
        registerNumber: '006P',
        name: 'ABEROS Sp. z o.o.',
        townKey: 'miedzychod-dolsk',
    },
    {
        registerNumber: '007P',
        name: 'ATC s.c. Wojciech Kaczmarek, Daniel Kaczmarek',
        townKey: 'miedzychod-dolsk',
    },
    {
        registerNumber: '013P',
        name: 'Wojewódzki Ośrodek Ruchu Drogowego w Kaliszu',
        townKey: 'kalisz',
    },
    {
        registerNumber: '014P',
        name: 'AUTONOME Sp. z o.o.',
        townKey: 'bednary',
    },
    {
        registerNumber: '015P',
        name: 'RODAN GROUP ROGOZIŃSKI Spółka komandytowa',
        townKey: 'poznan',
    },
    {
        registerNumber: '017P',
        name: 'SPEED-DAY Sp. z o.o.',
        townKey: 'kalisz',
    },
    {
        registerNumber: '018P',
        name: 'AUTOMOBILKLUB WIELKOPOLSKI',
        townKey: 'kalisz',
    },
];

export const ODTJ_REGISTERS: OdtjRegister[] = [
    {
        voivodeship: 'dolnoslaskie',
        status: 'PUBLISHED',
        url: 'https://www.gov.pl/web/dolnoslaski-uw/Rejestr-przedsiebiorcow-prowadzacych-osrodek-doskonalenia-techniki-jazdy',
        asOf: null,
    },
    {
        voivodeship: 'kujawsko-pomorskie',
        status: 'PUBLISHED',
        url: 'https://bip.bydgoszcz.uw.gov.pl/261/rejestr-osrodkow-doskonalenia-techniki-jazdy.html',
        asOf: null,
    },
    {
        voivodeship: 'lubelskie',
        status: 'PUBLISHED',
        url: 'https://luwwlublinie.bip.gov.pl/wydzial-infrastruktury-rejestry/rejestr-przedsiebiorcow.html',
        asOf: '2026-03-25',
    },
    {
        voivodeship: 'lubuskie',
        status: 'PUBLISHED',
        url: 'https://bip.lubuskie.uw.gov.pl/infrastruktura/Osrodki_doskonalenia_techniki_jazdy',
        asOf: null,
    },
    {
        voivodeship: 'lodzkie',
        status: 'NOT_PUBLISHED',
        url: 'https://www.gov.pl/web/uw-lodzki/oddzial-komunikacji',
        asOf: null,
    },
    {
        voivodeship: 'malopolskie',
        status: 'PUBLISHED',
        url: 'https://bip.malopolska.pl/muw,a,1176318,rejestr-przedsiebiorcow-prowadzacych-osrodek-doskonalenia-techniki-jazdy.html',
        asOf: null,
    },
    {
        voivodeship: 'mazowieckie',
        status: 'PUBLISHED',
        url: 'https://www.gov.pl/web/uw-mazowiecki/rejestr-przedsiebiorcow-prowadzacych-osrodek-doskonalenia-techniki-jazdy2',
        asOf: '2026-08-11',
    },
    {
        voivodeship: 'opolskie',
        status: 'PUBLISHED',
        url: 'https://www.gov.pl/web/uw-opolski/wykaz-osrodkow-doskonalenia-techniki-jazdy-na-terenie-wojewodztwa-opolskiego',
        asOf: null,
    },
    {
        voivodeship: 'podkarpackie',
        status: 'NOT_PUBLISHED',
        url: 'https://www.gov.pl/web/uw-podkarpacki/rejestry-ewidencje-archiwa',
        asOf: null,
    },
    {
        voivodeship: 'podlaskie',
        status: 'NOT_PUBLISHED',
        url: 'https://puw.bip.gov.pl/prowadzone-rejestry/',
        asOf: null,
    },
    {
        voivodeship: 'pomorskie',
        status: 'PUBLISHED',
        url: 'https://www.gov.pl/web/uw-pomorski/rejestr-przedsiebiorow-prowadzacych-osrodek-doskonalenia-techniki-jazdy',
        asOf: null,
    },
    {
        voivodeship: 'slaskie',
        status: 'PUBLISHED',
        url: 'https://www.katowice.uw.gov.pl/usluga/rejestry/rejestry',
        asOf: null,
    },
    {
        voivodeship: 'swietokrzyskie',
        status: 'PUBLISHED',
        url: 'https://ir.kielce.uw.gov.pl/ir/transport-i-zarzadzanie-ruchem/osrodki-doskonalenia-techniki/25527,Wpis-do-rejestru-przedsiebiorcow-prowadzacych-osrodek-doskonalenia-techniki-jazd.html',
        asOf: '2016-09-16',
    },
    {
        voivodeship: 'warminsko-mazurskie',
        status: 'NOT_PUBLISHED',
        url: 'https://www.gov.pl/web/uw-warminsko-mazurski/rejestry-prowadzone-w-urzedzie',
        asOf: null,
    },
    {
        voivodeship: 'wielkopolskie',
        status: 'PUBLISHED',
        url: 'https://www.poznan.uw.gov.pl/rejestry-ewidencje-i-archiwa/wydzial-infrastruktury',
        asOf: '2026-08-10',
    },
    {
        voivodeship: 'zachodniopomorskie',
        status: 'NOT_PUBLISHED',
        url: 'https://www.gov.pl/web/uw-zachodniopomorski/rejestry-i-ewidencje',
        asOf: null,
    },
];

/** The day this catalogue was read out of the sixteen registers. */
export const ODTJ_COLLECTED_ON = '2026-09-05';

export interface OdtjVoivodeshipGroup {
    voivodeship: Voivodeship;
    name: string;
    register: OdtjRegister;
    towns: { town: OdtjTown; centers: OdtjCenter[] }[];
    centerCount: number;
}

/** One group per voivodeship, in the order the registers are declared. */
export const getOdtjCoverage = (): OdtjVoivodeshipGroup[] =>
    ODTJ_REGISTERS.map((register) => {
        const towns = ODTJ_TOWNS.filter(
            (town) => town.voivodeship === register.voivodeship,
        ).map((town) => ({
            town,
            centers: ODTJ_CENTERS.filter(
                (center) => center.townKey === town.key,
            ),
        }));

        return {
            voivodeship: register.voivodeship,
            name: VOIVODESHIP_NAMES[register.voivodeship],
            register,
            towns,
            centerCount: towns.reduce(
                (total, entry) => total + entry.centers.length,
                0,
            ),
        };
    });

/** One marker per town, carrying the centres that sit in it. */
export const getOdtjMapPoints = (): {
    town: OdtjTown;
    centers: OdtjCenter[];
}[] =>
    ODTJ_TOWNS.map((town) => ({
        town,
        centers: ODTJ_CENTERS.filter((center) => center.townKey === town.key),
    }));
