interface WaitingQueueCounts {
    totalCount: number;
    withPreferenceCount: number;
    withActiveProposalCount: number;
    longWaitCount: number;
}

/**
 * The queue's counters; narrowed to one instructor, they name that instructor and
 * drop "Z preferencją", which there always equals the whole queue.
 */
export const getWaitingQueueTiles = (
    counts: WaitingQueueCounts,
    instructorName?: string,
) =>
    instructorName
        ? [
              {
                  label: 'Oczekujący',
                  value: counts.totalCount,
                  helper: `Czekają na instruktora: ${instructorName}`,
              },
              {
                  label: 'Propozycje instruktora',
                  value: counts.withActiveProposalCount,
                  helper: 'Wysłane do decyzji kursanta',
              },
              {
                  label: 'Długo czekają na wybranego',
                  value: counts.longWaitCount,
                  helper: `Najdłużej czekają na: ${instructorName}, warto zaproponować innego instruktora`,
              },
          ]
        : [
              {
                  label: 'Oczekujący',
                  value: counts.totalCount,
                  helper: 'Aktywni bez przypisanego instruktora',
              },
              {
                  label: 'Z preferencją',
                  value: counts.withPreferenceCount,
                  helper: 'Czekają na konkretnego instruktora',
              },
              {
                  label: 'Propozycje instruktora',
                  value: counts.withActiveProposalCount,
                  helper: 'Wysłane do decyzji kursanta',
              },
              // Only learners waiting for a named instructor: the estimate needs a queue position.
              {
                  label: 'Długo czekają na wybranego',
                  value: counts.longWaitCount,
                  helper: 'Z preferencją, czekają najdłużej: warto zaproponować innego instruktora',
              },
          ];
