import { timingSafeEqual } from "node:crypto";

/**
 * Тихий доступ к подаче заявок после закрытия сезона.
 *
 * Оргкомитет иногда принимает отдельные заявки после дедлайна. Публично
 * приём остаётся закрытым («Приём заявок завершён»), а по секретной ссылке
 * /apply?late=<ключ> форма отправляется.
 *
 * Ключ задаётся в env LATE_APPLY_KEY на сервере. Пустое значение — режим выключен.
 * После окончания поздней подачи ключ нужно удалить/сменить.
 */

const KEY = process.env.LATE_APPLY_KEY?.trim() ?? "";

export function lateApplyConfigured(): boolean {
  return KEY.length > 0;
}

export function isLateApplyKey(value: unknown): boolean {
  if (!KEY) return false;
  const candidate = String(value ?? "").trim();
  if (!candidate || candidate.length !== KEY.length) return false;
  try {
    return timingSafeEqual(Buffer.from(candidate), Buffer.from(KEY));
  } catch {
    return false;
  }
}
