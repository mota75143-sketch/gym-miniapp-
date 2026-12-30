import { createHmac, timingSafeEqual } from "node:crypto";
export function verified(raw: string, id: string, token: string) {
  const params = new URLSearchParams(raw),
    hash = Buffer.from(params.get("hash") || "", "hex");
  params.delete("hash");
  params.sort();
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const expected = createHmac("sha256", secret)
    .update([...params].map(([k, v]) => k + "=" + v).join("\n"))
    .digest();
  const age = Date.now() / 1000 - Number(params.get("auth_date"));
  try {
    return (
      hash.length === 32 &&
      timingSafeEqual(hash, expected) &&
      age >= -60 &&
      age < 86400 &&
      String(JSON.parse(params.get("user")!).id) === id
    );
  } catch {
    return false;
  }
}
