import { z } from "zod";
const jpeg = z
  .string()
  .max(1800000)
  .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/);
const reports = z.array(
  z.object({
    day: z.iso.date(),
    photo: jpeg,
    image: jpeg.optional(),
    generatedAt: z.number().optional(),
    color: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i)
      .optional(),
    note: z.string().max(800).optional(),
    weight: z.number().optional(),
  }),
);
export type Report = z.infer<typeof reports>[number];
export function gallery(user: string) {
  function transaction(values?: Report[]) {
    return new Promise<Report[]>((resolve, reject) => {
      const req = indexedDB.open("strength-gallery", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("photos");
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const db = req.result,
          tx = db.transaction("photos", values ? "readwrite" : "readonly"),
          store = tx.objectStore("photos");
        const op = values ? store.put(values, user) : store.get(user);
        tx.oncomplete = () => resolve(values ?? op.result ?? []);
        tx.onabort = () => reject(tx.error);
        db.close();
      };
    });
  }
  return {
    load: () => transaction(),
    save: (v: Report[]) => transaction(reports.parse(v)),
    parse: (value: unknown) => reports.parse(value),
  };
}
export async function compress(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = document.createElement("canvas"),
    scale = Math.min(1, 960 / Math.max(img.width, img.height));
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}
