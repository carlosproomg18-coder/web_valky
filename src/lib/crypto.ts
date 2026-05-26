import { createCipheriv, createDecipheriv, randomBytes, createHash, timingSafeEqual } from "crypto";

// Deriva una clave AES-256 a partir del secreto del servidor
function deriveKey(secret: string): Buffer {
  return createHash("sha256").update(secret).digest();
}

/**
 * Cifra un payload JSON con AES-256-GCM.
 * Formato de salida: hex(iv):hex(authTag):hex(ciphertext)
 */
export function encryptSession(
  payload: Record<string, unknown>,
  secret: string
): string {
  const key = deriveKey(secret);
  const iv = randomBytes(12); // 96-bit IV recomendado para GCM
  const cipher = createCipheriv("aes-256-gcm", key, iv);

  const plaintext = JSON.stringify(payload);
  let encrypted = cipher.update(plaintext, "utf8", "hex");
  encrypted += cipher.final("hex");

  const authTag = cipher.getAuthTag().toString("hex");
  return `${iv.toString("hex")}:${authTag}:${encrypted}`;
}

/**
 * Descifra una sesión cifrada con AES-256-GCM.
 * Devuelve null si la sesión es inválida, ha sido manipulada, o ha expirado.
 */
export function decryptSession(
  encryptedData: string,
  secret: string
): Record<string, unknown> | null {
  try {
    const parts = encryptedData.split(":");
    if (parts.length !== 3) return null;

    const [ivHex, authTagHex, ciphertext] = parts;
    const key = deriveKey(secret);
    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");

    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(ciphertext, "hex", "utf8");
    decrypted += decipher.final("utf8");

    const parsed = JSON.parse(decrypted);

    // Verificar expiración
    if (typeof parsed.exp === "number" && Date.now() > parsed.exp) {
      return null;
    }

    return parsed;
  } catch {
    // Cualquier error (descifrado fallido, JSON inválido, tag de auth incorrecto)
    // significa que la sesión fue manipulada o es inválida
    return null;
  }
}

/**
 * Comparación en tiempo constante para mitigar ataques de temporización.
 * Siempre compara la misma cantidad de bytes independientemente de dónde difieren las cadenas.
 */
export function timingSafeCompare(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, "utf8");
    const bufB = Buffer.from(b, "utf8");

    // Si las longitudes difieren, comparamos bufA consigo mismo para mantener
    // tiempo constante y luego retornamos false
    if (bufA.length !== bufB.length) {
      timingSafeEqual(bufA, bufA);
      return false;
    }

    return timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}
