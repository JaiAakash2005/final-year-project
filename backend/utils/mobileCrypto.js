import crypto from "crypto";
import dotenv from "dotenv";

dotenv.config({
  path: new URL("../.env", import.meta.url).pathname,
});

const ALGORITHM = "aes-256-gcm";

const keyHex =
  process.env.MOBILE_ENCRYPTION_KEY ||
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
console.log(keyHex);

console.log("ENV KEY LENGTH:", keyHex?.length);

const KEY = Buffer.from(keyHex, "hex");

console.log("KEY BYTE LENGTH:", KEY.length);

if (KEY.length !== 32) {
  throw new Error("Invalid AES-256-GCM key length");
}

export function encryptMobile(mobile) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);

  const encrypted = Buffer.concat([
    cipher.update(mobile, "utf8"),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString(
    "hex"
  )}`;
}

export function hashMobile(mobile) {
  const salt =
    process.env.MOBILE_HASH_SALT ||
    "a3f1d9e2c7b84d6a9f2a1c3e7b8d4e9f5c2a1b7d8e9c6f4a3b2d1e0f9a8b7c6";

  if (!salt) {
    throw new Error("MOBILE_HASH_SALT is missing in environment variables");
  }

  const normalizedMobile = String(mobile).trim();

  return crypto
    .createHash("sha256")
    .update(normalizedMobile + salt.trim())
    .digest("hex");
}

export function decryptMobile(payload) {
  const [ivHex, tagHex, encryptedHex] = payload.split(":");

  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(tagHex, "hex");
  const encrypted = Buffer.from(encryptedHex, "hex");

  const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

console.log(hashMobile("6369871905"));
//31424339aa83924957051e6016ef08df6485bf9c0ab6909072f15d7a5e266fb8
