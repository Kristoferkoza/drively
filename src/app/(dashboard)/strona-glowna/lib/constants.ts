const userData = {
    name: 'Adam',
    theoryProgress: 68,
    questionsCompleted: 680,
    totalQuestions: 1000,
    hoursCompleted: 14,
    totalHours: 30,
    recentTopics: ['Parkowanie', 'Ronda', 'Skrzyżowania'],
    streak: 7,
    nextMilestone: '15 godzin jazdy',
};

interface UserDataOverrides {
    name?: string;
}

export const getUserData = ({ name }: UserDataOverrides = {}) => {
    return {
        ...userData,
        name: name ?? userData.name,
    };
};
