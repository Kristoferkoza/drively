// Every control that starts a mock exam reads the backend's canCreateExamSession through this.
export const getExamStartLabel = (canCreateExamSession: boolean) =>
    canCreateExamSession ? 'Rozpocznij egzamin' : 'Limit na dziś wykorzystany';
