import { createHash } from "node:crypto";
import { rateLimit } from "./rate-limit";

export const APPLICATION_RATE_WINDOW_MS = 10 * 60 * 1000;
export const APPLICATION_ATTEMPTS_PER_PERSON = 30;
export const APPLICATION_ATTEMPTS_PER_IP = 200;
export const APPLICATION_RATE_ERROR = "Слишком частые попытки отправки. Подождите 10 минут и попробуйте снова. Данные заявки сохранены в форме.";

/** Personal burst limit plus a wider shared-network limit. No email restriction on nomination count. */
export function checkApplicationRateLimit(input: { ip: string; userId?: string | null; email?: string | null }): boolean {
  const identity = input.userId ? `user:${input.userId}` : `email:${(input.email ?? "").trim().toLowerCase()}`;
  const key = createHash("sha256").update(identity).digest("hex");
  if (!rateLimit(`apply:v2:person:${key}`, APPLICATION_ATTEMPTS_PER_PERSON, APPLICATION_RATE_WINDOW_MS)) return false;
  const ip = input.ip.trim();
  return !ip || ip === "unknown" || rateLimit(`apply:v2:ip:${ip}`, APPLICATION_ATTEMPTS_PER_IP, APPLICATION_RATE_WINDOW_MS);
}
