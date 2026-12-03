export const minBookingMinutes = 30
export const maxBookingMinutes = 120

export function minutes(time: string) {
  const [hours, mins] = time.split(':').map(Number)
  return hours * 60 + mins
}
