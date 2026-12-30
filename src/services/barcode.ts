import {
  MultiFormatReader,
  BarcodeFormat,
  DecodeHintType,
  BinaryBitmap,
  HybridBinarizer,
  RGBLuminanceSource,
} from "@zxing/library";

export async function decodeBarcode(file: File) {
  const img = new Image(),
    url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
    const w = Math.round(img.width * scale),
      h = Math.round(img.height * scale);
    const canvas = document.createElement("canvas");
    for (const rotated of [false, true]) {
      canvas.width = rotated ? h : w;
      canvas.height = rotated ? w : h;
      const ctx = canvas.getContext("2d")!;
      if (rotated) {
        ctx.translate(h, 0);
        ctx.rotate(Math.PI / 2);
      }
      ctx.drawImage(img, 0, 0, w, h);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const gray = new Uint8ClampedArray(w * h);
      for (let i = 0; i < gray.length; i++)
        gray[i] =
          (pixels.data[i * 4] +
            2 * pixels.data[i * 4 + 1] +
            pixels.data[i * 4 + 2]) /
          4;
      const source = new RGBLuminanceSource(gray, canvas.width, canvas.height);
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.EAN_13,
        BarcodeFormat.EAN_8,
        BarcodeFormat.UPC_A,
        BarcodeFormat.UPC_E,
        BarcodeFormat.CODE_128,
      ]);
      hints.set(DecodeHintType.TRY_HARDER, true);
      try {
        return new MultiFormatReader()
          .decode(new BinaryBitmap(new HybridBinarizer(source)), hints)
          .getText();
      } catch {
        continue;
      }
    }
    throw Error();
  } finally {
    URL.revokeObjectURL(url);
  }
}
