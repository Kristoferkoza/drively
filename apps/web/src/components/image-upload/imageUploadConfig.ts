export type ImageUploadConfig = {
    accept: string;
    maxSourceFileSize: number;
    targetWidth: number;
    targetHeight: number;
    aspectRatio: number;
    outputFileName: string;
    title: string;
    description: string;
    dropzoneLabel: string;
    helperText: string;
};

export const imageUploadAccept = 'image/jpeg,image/png,image/webp';

export const profileAvatarUploadConfig: ImageUploadConfig = {
    accept: imageUploadAccept,
    maxSourceFileSize: 8 * 1024 * 1024,
    targetWidth: 512,
    targetHeight: 512,
    aspectRatio: 1,
    outputFileName: 'avatar.webp',
    title: 'Zdjęcie profilowe',
    description: 'Przytnij zdjęcie do kwadratu przed zapisaniem.',
    dropzoneLabel: 'Przeciągnij zdjęcie tutaj albo kliknij, aby wybrać plik',
    helperText:
        'JPG, PNG lub WebP do 8 MB. Po zapisie kolejna zmiana będzie możliwa po 12 godzinach.',
};

export const schoolLogoUploadConfig: ImageUploadConfig = {
    accept: imageUploadAccept,
    maxSourceFileSize: 8 * 1024 * 1024,
    targetWidth: 512,
    targetHeight: 512,
    aspectRatio: 1,
    outputFileName: 'school-logo.webp',
    title: 'Logo szkoły',
    description:
        'Przytnij logo do kwadratu. Będzie widoczne w wyszukiwarce i profilu szkoły.',
    dropzoneLabel: 'Przeciągnij logo tutaj albo kliknij, aby wybrać plik',
    helperText: [
        'Najlepiej sprawdza się logo na prostym tle.',
        'Po zapisie kolejna zmiana będzie możliwa po 12 godzinach.',
    ].join(' '),
};

export const schoolCoverUploadConfig: ImageUploadConfig = {
    accept: imageUploadAccept,
    maxSourceFileSize: 8 * 1024 * 1024,
    targetWidth: 1280,
    targetHeight: 720,
    aspectRatio: 16 / 9,
    outputFileName: 'school-cover.webp',
    title: 'Zdjęcie w tle szkoły',
    description:
        'Przytnij zdjęcie do proporcji 16:9 używanej w wyszukiwarce i profilu szkoły.',
    dropzoneLabel: 'Przeciągnij zdjęcie tutaj albo kliknij, aby wybrać plik',
    helperText:
        'JPG, PNG lub WebP do 8 MB. Po zapisie kolejna zmiana będzie możliwa po 12 godzinach.',
};
