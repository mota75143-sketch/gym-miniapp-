import WebApp from "@twa-dev/sdk";
import type { Kind, Result } from "./contracts";
export const user = WebApp.initDataUnsafe.user;
const id = String(user?.id ?? "local");
export function init() {
  WebApp.ready();
  WebApp.expand();
  if (WebApp.isVersionAtLeast("6.1")) {
    WebApp.setHeaderColor("#0B0B0D");
    WebApp.setBackgroundColor("#0B0B0D");
  }
  if (WebApp.isVersionAtLeast("7.7")) WebApp.disableVerticalSwipes();
}
export function vibrate() {
  if (WebApp.isVersionAtLeast("6.1"))
    WebApp.HapticFeedback.impactOccurred("medium");
}
export async function ask<K extends Kind>(
  type: K,
  payload: unknown,
): Promise<Result<K>> {
  const res = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type,
      payload,
      telegramUserId: id,
      initData: WebApp.initData,
    }),
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "Ошибка запроса");
  return result;
}

export const credentials = () => ({
  telegramUserId: id,
  initData: WebApp.initData,
});
