WORK_PERMISSION_LABELS = {
    "canTeachLessons": "Prowadzenie zajęć",
    "canViewLessons": "Podgląd zajęć",
    "canManageLessons": "Zarządzanie zajęciami",
    "canManageAvailability": "Dostępność kadry",
    "canViewStudents": "Kursanci",
    "canManageStudents": "Edycja kursantów",
    "canViewExams": "Egzaminy kursantów",
    "canManageExams": "Edycja egzaminów kursantów",
    "canViewDocuments": "Dokumenty kursantów",
    "canManageDocuments": "Edycja dokumentów kursantów",
    "canViewStaff": "Kadra",
    "canManageStaff": "Edycja kadry",
    "canManageStaffPermissions": "Uprawnienia kadry",
    "canViewVehicles": "Pojazdy",
    "canManageVehicles": "Zarządzanie pojazdami",
    "canManageAnnouncements": "Zarządzanie ogłoszeniami",
    "canViewPricing": "Cennik",
    "canManagePricing": "Edycja cennika",
    "canManageCourseCatalog": "Katalog kursów",
    "canViewReviews": "Opinie i oceny",
    "canManageReviews": "Zarządzanie opiniami",
    "canViewReports": "Raporty",
    "canExportReports": "Eksport raportów",
    "canViewFinances": "Finanse",
    "canManageFinances": "Zarządzanie finansami",
    "canViewSchoolSettings": "Podgląd ustawień szkoły",
    "canEditSchoolSettings": "Ustawienia szkoły",
}

EMPTY_WORK_PERMISSIONS = {key: False for key in WORK_PERMISSION_LABELS}

INSTRUCTOR_WORK_PERMISSIONS = {
    **EMPTY_WORK_PERMISSIONS,
    "canTeachLessons": True,
    "canViewLessons": True,
    "canViewStudents": True,
    "canViewDocuments": True,
    "canViewVehicles": True,
    "canViewPricing": True,
    "canViewReviews": True,
    "canViewSchoolSettings": True,
}

MANAGER_WORK_PERMISSIONS = {
    **{key: True for key in WORK_PERMISSION_LABELS},
}
