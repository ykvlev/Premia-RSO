/** Shared limits and counting for browser text and multipart FormData. */
export const APPLICATION_TEXT_LIMIT = 5000;

export function normalizeApplicationText(value: string): string {
  return value.replace(/\r\n?/g, "\n").trim();
}

export function applicationTextLength(value: string): number {
  return Array.from(normalizeApplicationText(value)).length;
}

export function applicationTextError(label: string, value: string): string | null {
  const length = applicationTextLength(value);
  return length > APPLICATION_TEXT_LIMIT
    ? `Поле «${label}»: ${length} символов. Максимум — ${APPLICATION_TEXT_LIMIT}.`
    : null;
}
