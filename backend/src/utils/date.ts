const DAY_IN_MS = 24 * 60 * 60 * 1000;

export const isValidDateString = (value: string): boolean => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export const startOfDayIST = (value: string): Date => new Date(`${value}T00:00:00+05:30`);

export const startOfNextDayIST = (value: string): Date =>
  new Date(startOfDayIST(value).getTime() + DAY_IN_MS);
