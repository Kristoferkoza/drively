import type { WorkLesson } from './schemas';
import { workLessonsSchema } from './schemas';

export const mockWorkLessons: WorkLesson[] = workLessonsSchema.parse([
    {
        uuid: '11111111-1111-4111-8111-111111111111',
        status: 'cancelled',
        startTime: '08:00',
        endTime: '09:30',
        studentName: 'Alicja Nowak',
        vehicleName: 'Toyota Yaris Cross',
        category: 'B',
    },
    {
        uuid: '22222222-2222-4222-8222-222222222222',
        status: 'completed',
        startTime: '10:00',
        endTime: '11:00',
        studentName: 'Michał Zieliński',
        vehicleName: 'Hyundai i20',
        category: 'B+E',
    },
    {
        uuid: '33333333-3333-4333-8333-333333333333',
        status: 'scheduled',
        startTime: '12:15',
        endTime: '13:45',
        studentName: 'Karolina Krawczyk',
        vehicleName: 'Kia Rio',
        category: 'B',
    },
    {
        uuid: '44444444-4444-4444-8444-444444444444',
        status: 'scheduled',
        startTime: '15:00',
        endTime: '16:30',
        studentName: 'Piotr Lewandowski',
        vehicleName: 'Skoda Fabia',
        category: 'D',
    },
    {
        uuid: '55555555-5555-4555-8555-555555555555',
        status: 'completed',
        startTime: '17:00',
        endTime: '18:00',
        studentName: 'Natalia Wójcik',
        vehicleName: 'Toyota Corolla',
        category: 'B',
    },
    {
        uuid: '66666666-6666-4666-8666-666666666666',
        status: 'cancelled',
        startTime: '18:30',
        endTime: '19:30',
        studentName: 'Kacper Dąbrowski',
        vehicleName: 'Volkswagen Polo',
        category: 'AM',
    },
]);
