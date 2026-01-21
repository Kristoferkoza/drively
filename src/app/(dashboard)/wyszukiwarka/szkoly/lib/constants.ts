export interface DrivingSchool {
    id: string;
    name: string;
    description: string;
    address: string;
    city: string;
    phone: string;
    email: string;
    website?: string;
    openingHours: string;
    categories: string[];
    rating: number;
    reviewCount: number;
    passRate: number;
    images: string[];
    instructors: Instructor[];
    vehicles: Vehicle[];
    courses: Course[];
    reviews: Review[];
    refundPolicy: string;
}

export interface Instructor {
    id: string;
    name: string;
    avatar?: string;
    rating: number;
    reviewCount: number;
    experience: number;
    categories: string[];
    description: string;
}

export interface Vehicle {
    id: string;
    brand: string;
    model: string;
    year: number;
    category: string;
    image?: string;
}

export interface Course {
    id: string;
    category: string;
    basePrice: number;
    theoryHours: number;
    practiceHours: number;
    extras: CourseExtra[];
    installmentAvailable: boolean;
    installmentMonths?: number;
}

export interface CourseExtra {
    id: string;
    name: string;
    description: string;
    price: number;
}

export interface Review {
    id: string;
    authorName: string;
    authorAvatar?: string;
    rating: number;
    comment: string;
    date: string;
    category: string;
}

export const licenseCategories = [
    {
        id: 'AM',
        name: 'AM',
        description: 'Motorowery',
        icon: 'Bike',
        minAge: 14,
    },
    {
        id: 'A1',
        name: 'A1',
        description: 'Motocykle do 125cm³',
        icon: 'Bike',
        minAge: 16,
    },
    {
        id: 'A2',
        name: 'A2',
        description: 'Motocykle do 35kW',
        icon: 'Bike',
        minAge: 18,
    },
    {
        id: 'A',
        name: 'A',
        description: 'Motocykle bez ograniczeń',
        icon: 'Bike',
        minAge: 24,
    },
    {
        id: 'B1',
        name: 'B1',
        description: 'Czterokołowce',
        icon: 'Car',
        minAge: 16,
    },
    {
        id: 'B',
        name: 'B',
        description: 'Samochody osobowe',
        icon: 'Car',
        minAge: 18,
    },
    {
        id: 'C',
        name: 'C',
        description: 'Samochody ciężarowe',
        icon: 'Truck',
        minAge: 21,
    },
    { id: 'D', name: 'D', description: 'Autobusy', icon: 'Bus', minAge: 24 },
    {
        id: 'BE',
        name: 'B+E',
        description: 'Samochód z przyczepą',
        icon: 'Caravan',
        minAge: 18,
    },
    {
        id: 'CE',
        name: 'C+E',
        description: 'Ciężarówka z przyczepą',
        icon: 'Truck',
        minAge: 21,
    },
    {
        id: 'DE',
        name: 'D+E',
        description: 'Autobus z przyczepą',
        icon: 'Bus',
        minAge: 24,
    },
];

export const mockSchools: DrivingSchool[] = [
    {
        id: '1',
        name: 'AutoMistrz Szkoła Jazdy',
        description:
            'Jedna z najlepszych szkół jazdy w Warszawie z ponad 20-letnim doświadczeniem. Oferujemy profesjonalne szkolenia w przyjaznej atmosferze. Nasi instruktorzy to wykwalifikowani specjaliści z pasją do nauczania.',
        address: 'ul. Marszałkowska 100',
        city: 'Warszawa',
        phone: '+48 22 123 45 67',
        email: 'kontakt@automistrz.pl',
        website: 'www.automistrz.pl',
        openingHours: 'Pon-Pt: 8:00-20:00, Sob: 9:00-15:00',
        categories: ['B', 'A', 'A2', 'BE'],
        rating: 4.8,
        reviewCount: 342,
        passRate: 89,
        images: [
            'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=800',
            'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=800',
        ],
        instructors: [
            {
                id: 'i1',
                name: 'Marek Kowalski',
                avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200',
                rating: 4.9,
                reviewCount: 156,
                experience: 15,
                categories: ['B', 'BE'],
                description:
                    'Specjalizuję się w szkoleniu osób z lękiem przed jazdą. Cierpliwy i wyrozumiały.',
            },
            {
                id: 'i2',
                name: 'Anna Nowak',
                avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200',
                rating: 4.7,
                reviewCount: 98,
                experience: 8,
                categories: ['B', 'A', 'A2'],
                description:
                    'Młoda, dynamiczna instruktorka. Świetnie tłumaczę skomplikowane manewry.',
            },
        ],
        vehicles: [
            {
                id: 'v1',
                brand: 'Toyota',
                model: 'Yaris',
                year: 2023,
                category: 'B',
            },
            {
                id: 'v2',
                brand: 'Volkswagen',
                model: 'Golf',
                year: 2022,
                category: 'B',
            },
            {
                id: 'v3',
                brand: 'Honda',
                model: 'CB500F',
                year: 2023,
                category: 'A2',
            },
        ],
        courses: [
            {
                id: 'c1',
                category: 'B',
                basePrice: 2800,
                theoryHours: 30,
                practiceHours: 30,
                installmentAvailable: true,
                installmentMonths: 3,
                extras: [
                    {
                        id: 'e1',
                        name: 'Dodatkowe 5 godzin jazdy',
                        description: 'Pakiet 5 dodatkowych godzin praktyki',
                        price: 450,
                    },
                    {
                        id: 'e2',
                        name: 'Materiały premium',
                        description: 'Książka + dostęp do aplikacji z testami',
                        price: 120,
                    },
                    {
                        id: 'e3',
                        name: 'Jazda doszkalająca',
                        description: 'Pojedyncza godzina jazdy po kursie',
                        price: 100,
                    },
                ],
            },
            {
                id: 'c2',
                category: 'A2',
                basePrice: 2200,
                theoryHours: 30,
                practiceHours: 20,
                installmentAvailable: true,
                installmentMonths: 2,
                extras: [
                    {
                        id: 'e4',
                        name: 'Dodatkowe 3 godziny jazdy',
                        description: 'Pakiet 3 dodatkowych godzin praktyki',
                        price: 300,
                    },
                ],
            },
        ],
        reviews: [
            {
                id: 'r1',
                authorName: 'Katarzyna M.',
                rating: 5,
                comment:
                    'Świetna szkoła! Pan Marek to najlepszy instruktor jakiego mogłam trafić. Zdałam za pierwszym razem!',
                date: '2024-01-15',
                category: 'B',
            },
            {
                id: 'r2',
                authorName: 'Piotr K.',
                rating: 4,
                comment:
                    'Bardzo dobra organizacja, nowoczesne samochody. Polecam każdemu.',
                date: '2024-01-10',
                category: 'B',
            },
        ],
        refundPolicy:
            'Zwrot 100% przy rezygnacji przed rozpoczęciem kursu. Po rozpoczęciu - zwrot proporcjonalny do niewykorzystanych godzin minus opłata administracyjna 200 zł.',
    },
    {
        id: '2',
        name: 'Prawo Jazdy Express',
        description:
            'Szybko, skutecznie, profesjonalnie. Intensywne kursy dla osób, które cenią swój czas. Gwarantujemy elastyczne godziny zajęć dopasowane do Twojego harmonogramu.',
        address: 'ul. Puławska 50',
        city: 'Warszawa',
        phone: '+48 22 987 65 43',
        email: 'info@pjexpress.pl',
        openingHours: 'Pon-Nd: 7:00-22:00',
        categories: ['B', 'C', 'CE', 'D'],
        rating: 4.5,
        reviewCount: 189,
        passRate: 82,
        images: [
            'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=800',
        ],
        instructors: [
            {
                id: 'i3',
                name: 'Tomasz Wiśniewski',
                rating: 4.6,
                reviewCount: 87,
                experience: 12,
                categories: ['B', 'C', 'CE'],
                description:
                    'Specjalista od kategorii zawodowych. Przygotowuję kierowców do pracy w transporcie.',
            },
        ],
        vehicles: [
            {
                id: 'v4',
                brand: 'Skoda',
                model: 'Fabia',
                year: 2023,
                category: 'B',
            },
            { id: 'v5', brand: 'MAN', model: 'TGL', year: 2022, category: 'C' },
        ],
        courses: [
            {
                id: 'c3',
                category: 'B',
                basePrice: 2500,
                theoryHours: 30,
                practiceHours: 30,
                installmentAvailable: false,
                extras: [
                    {
                        id: 'e5',
                        name: 'Kurs ekspresowy',
                        description: 'Intensywny kurs w 3 tygodnie',
                        price: 300,
                    },
                ],
            },
            {
                id: 'c4',
                category: 'C',
                basePrice: 4500,
                theoryHours: 20,
                practiceHours: 30,
                installmentAvailable: true,
                installmentMonths: 4,
                extras: [],
            },
        ],
        reviews: [
            {
                id: 'r3',
                authorName: 'Michał R.',
                rating: 5,
                comment:
                    'Kurs ekspresowy to strzał w dziesiątkę. W miesiąc miałem prawo jazdy.',
                date: '2024-01-08',
                category: 'B',
            },
        ],
        refundPolicy:
            'Brak zwrotów po rozpoczęciu kursu. Możliwość przeniesienia niewykorzystanych godzin na inną osobę.',
    },
    {
        id: '3',
        name: 'Akademia Kierowcy Pro',
        description:
            'Premium szkoła jazdy dla wymagających. Indywidualne podejście do każdego kursanta. Najnowsze pojazdy i najwyższe standardy szkolenia.',
        address: 'ul. Złota 44',
        city: 'Warszawa',
        phone: '+48 22 555 66 77',
        email: 'premium@akpro.pl',
        website: 'www.akademiakierowcypro.pl',
        openingHours: 'Pon-Pt: 9:00-19:00',
        categories: ['B', 'A', 'A1', 'A2'],
        rating: 4.9,
        reviewCount: 456,
        passRate: 94,
        images: [
            'https://images.unsplash.com/photo-1489824904134-891ab64532f1?w=800',
            'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800',
        ],
        instructors: [
            {
                id: 'i4',
                name: 'Robert Mazur',
                avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200',
                rating: 5.0,
                reviewCount: 234,
                experience: 20,
                categories: ['B'],
                description:
                    'Mistrz Polski w rajdach samochodowych. Uczę techniki jazdy na najwyższym poziomie.',
            },
            {
                id: 'i5',
                name: 'Ewa Stańczyk',
                avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200',
                rating: 4.8,
                reviewCount: 145,
                experience: 10,
                categories: ['A', 'A1', 'A2'],
                description:
                    'Pasjonatka motocykli. Bezpiecznie wprowadzę Cię w świat jednośladów.',
            },
        ],
        vehicles: [
            {
                id: 'v6',
                brand: 'BMW',
                model: '118i',
                year: 2024,
                category: 'B',
            },
            {
                id: 'v7',
                brand: 'Mercedes',
                model: 'A180',
                year: 2024,
                category: 'B',
            },
            {
                id: 'v8',
                brand: 'BMW',
                model: 'G310R',
                year: 2023,
                category: 'A2',
            },
        ],
        courses: [
            {
                id: 'c5',
                category: 'B',
                basePrice: 3500,
                theoryHours: 30,
                practiceHours: 30,
                installmentAvailable: true,
                installmentMonths: 6,
                extras: [
                    {
                        id: 'e6',
                        name: 'Jazda doskonaląca',
                        description: 'Kurs techniki jazdy na torze',
                        price: 800,
                    },
                    {
                        id: 'e7',
                        name: 'Pakiet VIP',
                        description: 'Elastyczne godziny + pojazd premium',
                        price: 500,
                    },
                ],
            },
            {
                id: 'c6',
                category: 'A',
                basePrice: 3200,
                theoryHours: 30,
                practiceHours: 20,
                installmentAvailable: true,
                installmentMonths: 3,
                extras: [],
            },
        ],
        reviews: [
            {
                id: 'r4',
                authorName: 'Aleksandra W.',
                rating: 5,
                comment:
                    'Najlepsza szkoła w Warszawie. Robert to legenda - po jego kursie czuję się pewnie za kierownicą.',
                date: '2024-01-20',
                category: 'B',
            },
            {
                id: 'r5',
                authorName: 'Damian P.',
                rating: 5,
                comment:
                    'Drożej, ale warto. Jakość szkolenia i podejście instruktorów bezcenne.',
                date: '2024-01-18',
                category: 'B',
            },
        ],
        refundPolicy:
            'Pełny zwrot do 7 dni od rozpoczęcia kursu. Później zwrot 50% niewykorzystanej kwoty.',
    },
    {
        id: '4',
        name: 'Moto-Start Kraków',
        description:
            'Krakowska szkoła jazdy z tradycjami. Uczymy bezpiecznej jazdy od 1995 roku. Przyjazna atmosfera i indywidualne podejście.',
        address: 'ul. Dietla 80',
        city: 'Kraków',
        phone: '+48 12 345 67 89',
        email: 'kontakt@motostart.krakow.pl',
        openingHours: 'Pon-Pt: 8:00-18:00, Sob: 9:00-14:00',
        categories: ['B', 'A', 'AM'],
        rating: 4.6,
        reviewCount: 278,
        passRate: 86,
        images: [
            'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800',
        ],
        instructors: [
            {
                id: 'i6',
                name: 'Jan Krakowski',
                rating: 4.7,
                reviewCount: 167,
                experience: 25,
                categories: ['B'],
                description:
                    'Doświadczony instruktor z podejściem ojcowskim. Cierpliwość to moja mocna strona.',
            },
        ],
        vehicles: [
            {
                id: 'v9',
                brand: 'Toyota',
                model: 'Corolla',
                year: 2022,
                category: 'B',
            },
            {
                id: 'v10',
                brand: 'Yamaha',
                model: 'MT-07',
                year: 2023,
                category: 'A',
            },
        ],
        courses: [
            {
                id: 'c7',
                category: 'B',
                basePrice: 2400,
                theoryHours: 30,
                practiceHours: 30,
                installmentAvailable: true,
                installmentMonths: 2,
                extras: [
                    {
                        id: 'e8',
                        name: 'Dodatkowe 10 godzin',
                        description: 'Pakiet dodatkowych godzin jazdy',
                        price: 800,
                    },
                ],
            },
        ],
        reviews: [
            {
                id: 'r6',
                authorName: 'Zofia K.',
                rating: 5,
                comment:
                    'Pan Jan to cudowny człowiek. Dzięki niemu pokonałam strach przed jazdą.',
                date: '2024-01-05',
                category: 'B',
            },
        ],
        refundPolicy:
            'Zwrot proporcjonalny do niewykorzystanych zajęć. Bez dodatkowych opłat.',
    },
];

export const getSchoolById = (id: string): DrivingSchool | undefined => {
    return mockSchools.find((school) => school.id === id);
};

export const getSchoolsByCategory = (category: string): DrivingSchool[] => {
    return mockSchools.filter((school) => school.categories.includes(category));
};

export const getCourseBySchoolAndCategory = (
    schoolId: string,
    category: string,
): Course | undefined => {
    const school = getSchoolById(schoolId);
    return school?.courses.find((course) => course.category === category);
};
