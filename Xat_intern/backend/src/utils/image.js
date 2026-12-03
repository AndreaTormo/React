export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const imageTypes = [
  {
    contentType: "image/png",
    extension: "png",
    signature: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  },
  { contentType: "image/jpeg", extension: "jpg", signature: Buffer.from([0xff, 0xd8, 0xff]) },
  { contentType: "image/gif", extension: "gif", signatures: ["GIF87a", "GIF89a"] },
  {
    contentType: "image/webp",
    extension: "webp",
    riff: true
  }
];

export function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer)) return null;

  for (const type of imageTypes) {
    if (type.signature && buffer.subarray(0, type.signature.length).equals(type.signature)) {
      return { contentType: type.contentType, extension: type.extension };
    }
    if (type.signatures?.some((signature) => buffer.subarray(0, 6).toString("ascii") === signature)) {
      return { contentType: type.contentType, extension: type.extension };
    }
    if (
      type.riff &&
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
      return { contentType: type.contentType, extension: type.extension };
    }
  }
  return null;
}
