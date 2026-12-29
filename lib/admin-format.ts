/** The shop runs on Nigerian time, whatever timezone the server uses. */
export function formatDate(date: Date, withTime = false) {
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", ...(withTime ? { timeStyle: "short" as const } : {}), timeZone: "Africa/Lagos" }).format(date);
}
