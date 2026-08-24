/**
 * Which status transition each of an inquiry row's two buttons performs
 * (QA-WEB-048).
 *
 * Both buttons are round trips: the one that marks a row "Skontaktowano się"
 * is the same one that undoes it, exactly like the existing "Zamknij" /
 * "Przywróć" pair. Before this fix only the closed state had a way back - a
 * row marked as contacted by mistake had no button that returned it to
 * "Nowe", even though the backend already clears the "handled by" stamp for
 * that transition (`set_student_lead_status`).
 */
export interface LeadStatusButton {
    targetStatus: 'NEW' | 'CONTACTED' | 'CLOSED';
    label: string;
}

export const resolveContactedButton = (status: string): LeadStatusButton =>
    status === 'CONTACTED'
        ? { targetStatus: 'NEW', label: 'Cofnij' }
        : { targetStatus: 'CONTACTED', label: 'Skontaktowano się' };

export const resolveClosedButton = (status: string): LeadStatusButton =>
    status === 'CLOSED'
        ? { targetStatus: 'NEW', label: 'Przywróć' }
        : { targetStatus: 'CLOSED', label: 'Zamknij' };
