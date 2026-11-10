/** Finnish count labels: 1 takes the nominative singular, other counts the partitive. */
export function pluralFi(count: number, singular: string, partitive: string) {
  return `${count} ${count === 1 ? singular : partitive}`;
}

export const exercisesLabel = (n: number) => pluralFi(n, 'liike', 'liikettä');
export const setsLabel = (n: number) => pluralFi(n, 'sarja', 'sarjaa');
export const workoutsLabel = (n: number) => pluralFi(n, 'treeni', 'treeniä');
export const daysLabel = (n: number) => pluralFi(n, 'päivä', 'päivää');
export const weeksLabel = (n: number) => pluralFi(n, 'viikko', 'viikkoa');
export const repsLabel = (n: number) => pluralFi(n, 'toisto', 'toistoa');
