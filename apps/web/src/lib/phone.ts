// Shared phone number handling for every form that asks for one (registration,
// social onboarding, profile, school settings and both public contact forms).
//
// The field is split into a dialling code picked from a list and the national
// digits typed by hand, so nobody has to decide whether "+48" and the spaces
// belong in the box. Whatever the person types, the form stores one shape:
// "+48 123 456 789".

export interface PhoneCountry {
    /**
     * ISO 3166-1 alpha-2, and the only stable key here: dialling codes are
     * shared (+1 by the whole North American plan, +7 by Russia and Kazakhstan,
     * +44 by the United Kingdom and the Crown dependencies).
     */
    code: string;
    /** Calling code without the leading plus, digits only. */
    dial: string;
    /** Polish name, baked in rather than resolved at runtime. */
    name: string;
}

/** E.164 caps a number at 15 digits, dialling code included. */
const MAX_E164_DIGITS = 15;

/*
 * Every country, because a missing one is a person who cannot finish signing up,
 * and Poland first because that is who the product is for.
 *
 * Generated from the public `datasets/country-codes` table (column `Dial`), with
 * the names taken from `Intl.DisplayNames` in Polish so no translation is
 * maintained by hand. A country whose numbers carry a sub-prefix keeps it (the
 * Bahamas is +1242), which is how those numbers are written anyway and what
 * makes parsing land on the right country. Refresh the table by regenerating it
 * from the same source, not by editing rows one at a time.
 */
export const PHONE_COUNTRIES: readonly PhoneCountry[] = [
    { code: 'PL', dial: '48', name: 'Polska' },
    { code: 'AF', dial: '93', name: 'Afganistan' },
    { code: 'AL', dial: '355', name: 'Albania' },
    { code: 'DZ', dial: '213', name: 'Algieria' },
    { code: 'AD', dial: '376', name: 'Andora' },
    { code: 'AO', dial: '244', name: 'Angola' },
    { code: 'AI', dial: '1264', name: 'Anguilla' },
    { code: 'AQ', dial: '672', name: 'Antarktyda' },
    { code: 'AG', dial: '1268', name: 'Antigua i Barbuda' },
    { code: 'SA', dial: '966', name: 'Arabia Saudyjska' },
    { code: 'AR', dial: '54', name: 'Argentyna' },
    { code: 'AM', dial: '374', name: 'Armenia' },
    { code: 'AW', dial: '297', name: 'Aruba' },
    { code: 'AU', dial: '61', name: 'Australia' },
    { code: 'AT', dial: '43', name: 'Austria' },
    { code: 'AZ', dial: '994', name: 'Azerbejdżan' },
    { code: 'BS', dial: '1242', name: 'Bahamy' },
    { code: 'BH', dial: '973', name: 'Bahrajn' },
    { code: 'BD', dial: '880', name: 'Bangladesz' },
    { code: 'BB', dial: '1246', name: 'Barbados' },
    { code: 'BE', dial: '32', name: 'Belgia' },
    { code: 'BZ', dial: '501', name: 'Belize' },
    { code: 'BJ', dial: '229', name: 'Benin' },
    { code: 'BM', dial: '1441', name: 'Bermudy' },
    { code: 'BT', dial: '975', name: 'Bhutan' },
    { code: 'BY', dial: '375', name: 'Białoruś' },
    { code: 'BO', dial: '591', name: 'Boliwia' },
    { code: 'BA', dial: '387', name: 'Bośnia i Hercegowina' },
    { code: 'BW', dial: '267', name: 'Botswana' },
    { code: 'BR', dial: '55', name: 'Brazylia' },
    { code: 'BN', dial: '673', name: 'Brunei' },
    {
        code: 'IO',
        dial: '246',
        name: 'Brytyjskie Terytorium Oceanu Indyjskiego',
    },
    { code: 'VG', dial: '1284', name: 'Brytyjskie Wyspy Dziewicze' },
    { code: 'BG', dial: '359', name: 'Bułgaria' },
    { code: 'BF', dial: '226', name: 'Burkina Faso' },
    { code: 'BI', dial: '257', name: 'Burundi' },
    { code: 'CL', dial: '56', name: 'Chile' },
    { code: 'CN', dial: '86', name: 'Chiny' },
    { code: 'HR', dial: '385', name: 'Chorwacja' },
    { code: 'CI', dial: '225', name: 'Côte d’Ivoire' },
    { code: 'CW', dial: '599', name: 'Curaçao' },
    { code: 'CY', dial: '357', name: 'Cypr' },
    { code: 'TD', dial: '235', name: 'Czad' },
    { code: 'ME', dial: '382', name: 'Czarnogóra' },
    { code: 'CZ', dial: '420', name: 'Czechy' },
    { code: 'DK', dial: '45', name: 'Dania' },
    { code: 'CD', dial: '243', name: 'Demokratyczna Republika Konga' },
    { code: 'DM', dial: '1767', name: 'Dominika' },
    { code: 'DO', dial: '1809', name: 'Dominikana' },
    { code: 'DJ', dial: '253', name: 'Dżibuti' },
    { code: 'EG', dial: '20', name: 'Egipt' },
    { code: 'EC', dial: '593', name: 'Ekwador' },
    { code: 'ER', dial: '291', name: 'Erytrea' },
    { code: 'EE', dial: '372', name: 'Estonia' },
    { code: 'SZ', dial: '268', name: 'Eswatini' },
    { code: 'ET', dial: '251', name: 'Etiopia' },
    { code: 'FK', dial: '500', name: 'Falklandy' },
    { code: 'FJ', dial: '679', name: 'Fidżi' },
    { code: 'PH', dial: '63', name: 'Filipiny' },
    { code: 'FI', dial: '358', name: 'Finlandia' },
    { code: 'FR', dial: '33', name: 'Francja' },
    {
        code: 'TF',
        dial: '262',
        name: 'Francuskie Terytoria Południowe i Antarktyczne',
    },
    { code: 'GA', dial: '241', name: 'Gabon' },
    { code: 'GM', dial: '220', name: 'Gambia' },
    {
        code: 'GS',
        dial: '500',
        name: 'Georgia Południowa i Sandwich Południowy',
    },
    { code: 'GH', dial: '233', name: 'Ghana' },
    { code: 'GI', dial: '350', name: 'Gibraltar' },
    { code: 'GR', dial: '30', name: 'Grecja' },
    { code: 'GD', dial: '1473', name: 'Grenada' },
    { code: 'GL', dial: '299', name: 'Grenlandia' },
    { code: 'GE', dial: '995', name: 'Gruzja' },
    { code: 'GU', dial: '1671', name: 'Guam' },
    { code: 'GG', dial: '44', name: 'Guernsey' },
    { code: 'GY', dial: '592', name: 'Gujana' },
    { code: 'GF', dial: '594', name: 'Gujana Francuska' },
    { code: 'GP', dial: '590', name: 'Gwadelupa' },
    { code: 'GT', dial: '502', name: 'Gwatemala' },
    { code: 'GN', dial: '224', name: 'Gwinea' },
    { code: 'GW', dial: '245', name: 'Gwinea Bissau' },
    { code: 'GQ', dial: '240', name: 'Gwinea Równikowa' },
    { code: 'HT', dial: '509', name: 'Haiti' },
    { code: 'ES', dial: '34', name: 'Hiszpania' },
    { code: 'NL', dial: '31', name: 'Holandia' },
    { code: 'HN', dial: '504', name: 'Honduras' },
    { code: 'IN', dial: '91', name: 'Indie' },
    { code: 'ID', dial: '62', name: 'Indonezja' },
    { code: 'IQ', dial: '964', name: 'Irak' },
    { code: 'IR', dial: '98', name: 'Iran' },
    { code: 'IE', dial: '353', name: 'Irlandia' },
    { code: 'IS', dial: '354', name: 'Islandia' },
    { code: 'IL', dial: '972', name: 'Izrael' },
    { code: 'JM', dial: '1876', name: 'Jamajka' },
    { code: 'JP', dial: '81', name: 'Japonia' },
    { code: 'YE', dial: '967', name: 'Jemen' },
    { code: 'JE', dial: '44', name: 'Jersey' },
    { code: 'JO', dial: '962', name: 'Jordania' },
    { code: 'KY', dial: '1345', name: 'Kajmany' },
    { code: 'KH', dial: '855', name: 'Kambodża' },
    { code: 'CM', dial: '237', name: 'Kamerun' },
    { code: 'CA', dial: '1', name: 'Kanada' },
    { code: 'QA', dial: '974', name: 'Katar' },
    { code: 'KZ', dial: '7', name: 'Kazachstan' },
    { code: 'KE', dial: '254', name: 'Kenia' },
    { code: 'KG', dial: '996', name: 'Kirgistan' },
    { code: 'KI', dial: '686', name: 'Kiribati' },
    { code: 'CO', dial: '57', name: 'Kolumbia' },
    { code: 'KM', dial: '269', name: 'Komory' },
    { code: 'CG', dial: '242', name: 'Kongo' },
    { code: 'KR', dial: '82', name: 'Korea Południowa' },
    { code: 'KP', dial: '850', name: 'Korea Północna' },
    { code: 'CR', dial: '506', name: 'Kostaryka' },
    { code: 'CU', dial: '53', name: 'Kuba' },
    { code: 'KW', dial: '965', name: 'Kuwejt' },
    { code: 'LA', dial: '856', name: 'Laos' },
    { code: 'LS', dial: '266', name: 'Lesotho' },
    { code: 'LB', dial: '961', name: 'Liban' },
    { code: 'LR', dial: '231', name: 'Liberia' },
    { code: 'LY', dial: '218', name: 'Libia' },
    { code: 'LI', dial: '423', name: 'Liechtenstein' },
    { code: 'LT', dial: '370', name: 'Litwa' },
    { code: 'LU', dial: '352', name: 'Luksemburg' },
    { code: 'LV', dial: '371', name: 'Łotwa' },
    { code: 'MK', dial: '389', name: 'Macedonia Północna' },
    { code: 'MG', dial: '261', name: 'Madagaskar' },
    { code: 'YT', dial: '262', name: 'Majotta' },
    { code: 'MW', dial: '265', name: 'Malawi' },
    { code: 'MV', dial: '960', name: 'Malediwy' },
    { code: 'MY', dial: '60', name: 'Malezja' },
    { code: 'ML', dial: '223', name: 'Mali' },
    { code: 'MT', dial: '356', name: 'Malta' },
    { code: 'MP', dial: '1670', name: 'Mariany Północne' },
    { code: 'MA', dial: '212', name: 'Maroko' },
    { code: 'MQ', dial: '596', name: 'Martynika' },
    { code: 'MR', dial: '222', name: 'Mauretania' },
    { code: 'MU', dial: '230', name: 'Mauritius' },
    { code: 'MX', dial: '52', name: 'Meksyk' },
    { code: 'FM', dial: '691', name: 'Mikronezja' },
    { code: 'MM', dial: '95', name: 'Mjanma (Birma)' },
    { code: 'MD', dial: '373', name: 'Mołdawia' },
    { code: 'MC', dial: '377', name: 'Monako' },
    { code: 'MN', dial: '976', name: 'Mongolia' },
    { code: 'MS', dial: '1664', name: 'Montserrat' },
    { code: 'MZ', dial: '258', name: 'Mozambik' },
    { code: 'NA', dial: '264', name: 'Namibia' },
    { code: 'NR', dial: '674', name: 'Nauru' },
    { code: 'NP', dial: '977', name: 'Nepal' },
    { code: 'BQ', dial: '599', name: 'Niderlandy Karaibskie' },
    { code: 'DE', dial: '49', name: 'Niemcy' },
    { code: 'NE', dial: '227', name: 'Niger' },
    { code: 'NG', dial: '234', name: 'Nigeria' },
    { code: 'NI', dial: '505', name: 'Nikaragua' },
    { code: 'NU', dial: '683', name: 'Niue' },
    { code: 'NF', dial: '672', name: 'Norfolk' },
    { code: 'NO', dial: '47', name: 'Norwegia' },
    { code: 'NC', dial: '687', name: 'Nowa Kaledonia' },
    { code: 'NZ', dial: '64', name: 'Nowa Zelandia' },
    { code: 'OM', dial: '968', name: 'Oman' },
    { code: 'PK', dial: '92', name: 'Pakistan' },
    { code: 'PW', dial: '680', name: 'Palau' },
    { code: 'PA', dial: '507', name: 'Panama' },
    { code: 'PG', dial: '675', name: 'Papua-Nowa Gwinea' },
    { code: 'PY', dial: '595', name: 'Paragwaj' },
    { code: 'PE', dial: '51', name: 'Peru' },
    { code: 'PN', dial: '870', name: 'Pitcairn' },
    { code: 'PF', dial: '689', name: 'Polinezja Francuska' },
    { code: 'PR', dial: '1', name: 'Portoryko' },
    { code: 'PT', dial: '351', name: 'Portugalia' },
    { code: 'ZA', dial: '27', name: 'Republika Południowej Afryki' },
    { code: 'CF', dial: '236', name: 'Republika Środkowoafrykańska' },
    { code: 'CV', dial: '238', name: 'Republika Zielonego Przylądka' },
    { code: 'RE', dial: '262', name: 'Reunion' },
    { code: 'RU', dial: '7', name: 'Rosja' },
    { code: 'RO', dial: '40', name: 'Rumunia' },
    { code: 'RW', dial: '250', name: 'Rwanda' },
    { code: 'EH', dial: '212', name: 'Sahara Zachodnia' },
    { code: 'KN', dial: '1869', name: 'Saint Kitts i Nevis' },
    { code: 'LC', dial: '1758', name: 'Saint Lucia' },
    { code: 'VC', dial: '1784', name: 'Saint Vincent i Grenadyny' },
    { code: 'BL', dial: '590', name: 'Saint-Barthélemy' },
    { code: 'MF', dial: '590', name: 'Saint-Martin' },
    { code: 'PM', dial: '508', name: 'Saint-Pierre i Miquelon' },
    { code: 'SV', dial: '503', name: 'Salwador' },
    { code: 'WS', dial: '685', name: 'Samoa' },
    { code: 'AS', dial: '1684', name: 'Samoa Amerykańskie' },
    { code: 'SM', dial: '378', name: 'San Marino' },
    { code: 'SN', dial: '221', name: 'Senegal' },
    { code: 'RS', dial: '381', name: 'Serbia' },
    { code: 'SC', dial: '248', name: 'Seszele' },
    { code: 'SL', dial: '232', name: 'Sierra Leone' },
    { code: 'SG', dial: '65', name: 'Singapur' },
    { code: 'SX', dial: '1721', name: 'Sint Maarten' },
    { code: 'SK', dial: '421', name: 'Słowacja' },
    { code: 'SI', dial: '386', name: 'Słowenia' },
    { code: 'SO', dial: '252', name: 'Somalia' },
    { code: 'HK', dial: '852', name: 'SRA Hongkong (Chiny)' },
    { code: 'MO', dial: '853', name: 'SRA Makau (Chiny)' },
    { code: 'LK', dial: '94', name: 'Sri Lanka' },
    { code: 'US', dial: '1', name: 'Stany Zjednoczone' },
    { code: 'SD', dial: '249', name: 'Sudan' },
    { code: 'SS', dial: '211', name: 'Sudan Południowy' },
    { code: 'SR', dial: '597', name: 'Surinam' },
    { code: 'SJ', dial: '47', name: 'Svalbard i Jan Mayen' },
    { code: 'SY', dial: '963', name: 'Syria' },
    { code: 'CH', dial: '41', name: 'Szwajcaria' },
    { code: 'SE', dial: '46', name: 'Szwecja' },
    { code: 'TJ', dial: '992', name: 'Tadżykistan' },
    { code: 'TH', dial: '66', name: 'Tajlandia' },
    { code: 'TW', dial: '886', name: 'Tajwan' },
    { code: 'TZ', dial: '255', name: 'Tanzania' },
    { code: 'PS', dial: '970', name: 'Terytoria Palestyńskie' },
    { code: 'TL', dial: '670', name: 'Timor Wschodni' },
    { code: 'TG', dial: '228', name: 'Togo' },
    { code: 'TK', dial: '690', name: 'Tokelau' },
    { code: 'TO', dial: '676', name: 'Tonga' },
    { code: 'TT', dial: '1868', name: 'Trynidad i Tobago' },
    { code: 'TN', dial: '216', name: 'Tunezja' },
    { code: 'TR', dial: '90', name: 'Turcja' },
    { code: 'TM', dial: '993', name: 'Turkmenistan' },
    { code: 'TC', dial: '1649', name: 'Turks i Caicos' },
    { code: 'TV', dial: '688', name: 'Tuvalu' },
    { code: 'UG', dial: '256', name: 'Uganda' },
    { code: 'UA', dial: '380', name: 'Ukraina' },
    { code: 'UY', dial: '598', name: 'Urugwaj' },
    { code: 'UZ', dial: '998', name: 'Uzbekistan' },
    { code: 'VU', dial: '678', name: 'Vanuatu' },
    { code: 'WF', dial: '681', name: 'Wallis i Futuna' },
    { code: 'VA', dial: '3906', name: 'Watykan' },
    { code: 'VE', dial: '58', name: 'Wenezuela' },
    { code: 'HU', dial: '36', name: 'Węgry' },
    { code: 'GB', dial: '44', name: 'Wielka Brytania' },
    { code: 'VN', dial: '84', name: 'Wietnam' },
    { code: 'IT', dial: '39', name: 'Włochy' },
    { code: 'BV', dial: '47', name: 'Wyspa Bouveta' },
    { code: 'CX', dial: '61', name: 'Wyspa Bożego Narodzenia' },
    { code: 'IM', dial: '44', name: 'Wyspa Man' },
    { code: 'SH', dial: '290', name: 'Wyspa Świętej Heleny' },
    { code: 'AX', dial: '358', name: 'Wyspy Alandzkie' },
    { code: 'CK', dial: '682', name: 'Wyspy Cooka' },
    { code: 'VI', dial: '1340', name: 'Wyspy Dziewicze Stanów Zjednoczonych' },
    { code: 'HM', dial: '672', name: 'Wyspy Heard i McDonalda' },
    { code: 'CC', dial: '61', name: 'Wyspy Kokosowe' },
    { code: 'MH', dial: '692', name: 'Wyspy Marshalla' },
    { code: 'FO', dial: '298', name: 'Wyspy Owcze' },
    { code: 'SB', dial: '677', name: 'Wyspy Salomona' },
    { code: 'ST', dial: '239', name: 'Wyspy Świętego Tomasza i Książęca' },
    { code: 'ZM', dial: '260', name: 'Zambia' },
    { code: 'ZW', dial: '263', name: 'Zimbabwe' },
    { code: 'AE', dial: '971', name: 'Zjednoczone Emiraty Arabskie' },
];

/** Poland leads the table, and a test keeps it there. */
export const DEFAULT_COUNTRY = PHONE_COUNTRIES[0];

// Longest dialling code first, so "+1242..." resolves to the Bahamas rather than
// to the United States, whose code is a prefix of it.
const COUNTRIES_BY_DIAL_LENGTH = [...PHONE_COUNTRIES].sort(
    (a, b) => b.dial.length - a.dial.length,
);

interface ParsedPhone {
    /**
     * Null when the value carries no recognisable dialling code. When several
     * countries share the code, this is the first of them: the stored number
     * says nothing about which one it was, and the field shows only the code.
     */
    country: PhoneCountry | null;
    nationalDigits: string;
}

/**
 * Splits a stored number back into the two halves the field edits. A value
 * without a plus is treated as national digits, which is what every number
 * entered before this field existed looks like.
 */
export const parsePhoneValue = (value: string): ParsedPhone => {
    const trimmed = value.trim();

    if (!trimmed.startsWith('+')) {
        return { country: null, nationalDigits: trimmed.replace(/\D/g, '') };
    }

    const digits = trimmed.slice(1).replace(/\D/g, '');
    const country = COUNTRIES_BY_DIAL_LENGTH.find((candidate) =>
        digits.startsWith(candidate.dial),
    );

    if (!country) {
        return { country: null, nationalDigits: digits };
    }

    return { country, nationalDigits: digits.slice(country.dial.length) };
};

/**
 * Composes the value the form stores. No digits means no number at all, so an
 * untouched optional field stays empty instead of saving a bare dialling code.
 */
export const formatPhoneValue = (
    dialCode: string,
    nationalDigits: string,
): string => {
    const digits = nationalDigits.replace(/\D/g, '');

    if (!digits) {
        return '';
    }

    return `+${dialCode} ${digits.replace(/(\d{3})(?=\d)/g, '$1 ')}`;
};

/** Keeps the whole number inside the E.164 budget, dialling code included. */
export const clipNationalDigits = (digits: string, dialCode: string): string =>
    digits.replace(/\D/g, '').slice(0, MAX_E164_DIGITS - dialCode.length);

/**
 * Reconciles what a person just typed into the national-digits box against
 * the dialling code already picked next to it.
 *
 * A bare digit string carries no signal either way: Radom's own Polish area
 * code is "48", the same as the country's dialling code, so a national
 * number a Radom resident types by hand can start with the picked code's own
 * digits without being a duplicate of it. Guessing from digits alone would
 * silently corrupt that real number, so a value without a plus is trusted as
 * national digits, unchanged, exactly as before.
 *
 * A "+" is unambiguous. Nobody types a plus as a national digit, so its
 * presence means the box holds a full international number, typed by hand,
 * pasted from a contact list, or handed back by autofill (which frequently
 * fills a "tel-national" field with the international shape anyway). That
 * value is re-parsed instead of having the picked code glued onto it, which
 * is what produced a nonexistent number before this existed.
 */
export const reconcileTypedPhoneInput = (
    raw: string,
    pickedDialCode: string,
): { dialCode: string; nationalDigits: string } => {
    if (!raw.includes('+')) {
        return { dialCode: pickedDialCode, nationalDigits: raw };
    }

    const { country, nationalDigits } = parsePhoneValue(raw);
    return { dialCode: country?.dial ?? pickedDialCode, nationalDigits };
};
