export function getUtcYear(date: Date): number {
  return date.getUTCFullYear();
}

export function formatIndonesianDateUtc(date: Date): string {
  return date.toLocaleDateString('id-ID', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function calculateExactAgeUtc(birthDate: Date, deathDate: Date): number {
  let age = deathDate.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthDiff = deathDate.getUTCMonth() - birthDate.getUTCMonth();

  if (
    monthDiff < 0 ||
    (monthDiff === 0 && deathDate.getUTCDate() < birthDate.getUTCDate())
  ) {
    age -= 1;
  }

  return Math.max(0, age);
}
