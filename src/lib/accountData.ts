import { deleteAllUserData, getUserWorkoutsOnce } from '@/lib/firestore';
import { downloadBlob } from '@/lib/downloadFile';
import {
  buildWorkoutHistoryCsv,
  buildWorkoutHistoryJson,
} from '@/lib/workoutExport';

function todayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function exportWorkoutHistory(
  userEmail: string,
  format: 'csv' | 'json'
): Promise<number> {
  const workouts = await getUserWorkoutsOnce(userEmail);
  if (workouts.length === 0) {
    throw new Error('Ei treenihistoriaa vietäväksi.');
  }
  if (format === 'csv') {
    downloadBlob(
      new Blob([buildWorkoutHistoryCsv(workouts)], {
        type: 'text/csv;charset=utf-8',
      }),
      `salisiili-treenit-${todayStamp()}.csv`
    );
  } else {
    downloadBlob(
      new Blob([buildWorkoutHistoryJson(workouts)], {
        type: 'application/json;charset=utf-8',
      }),
      `salisiili-treenit-${todayStamp()}.json`
    );
  }
  return workouts.length;
}

export { deleteAllUserData };
