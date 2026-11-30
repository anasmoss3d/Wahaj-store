import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Strictly ASCII slug. Arabic product names have no ASCII characters, so this
 * returns "" for them — pair it with a SKU-based fallback in suggestProductSlug.
 */
export function asciiSlug(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

/**
 * Prefers readable Latin letters from the primary or English name; falls back to
 * the ASCII SKU (e.g. "candles-1002") when only Arabic text is given.
 * Last resort is a timestamped fallback so saves never fail.
 */
export function suggestProductSlug(name: string, sku: string, nameEn?: string | null) {
  return asciiSlug(name) || asciiSlug(nameEn ?? "") || asciiSlug(sku) || `product-${Date.now()}`;
}

/**
 * Placeholder stored while a product's real SKU is still generated
 * server-side. It is never shown to customers: the form disables the field
 * and the API replaces it on save.
 */
export const SKU_SUGGESTED = "WAH-AUTO";

/** Short readable stem for an auto SKU, e.g. "Black Luxury Tray" -> "BLACKLUXURYTRAY". */
export function skuStem(name: string) {
  const compact = asciiSlug(name).replace(/-/g, "").slice(0, 14);
  return compact.length >= 3 ? compact.toUpperCase() : "WAH";
}

function skuCounter(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return hash % 900 + 100;
}

/** Deterministic SKU preview for the admin form; the final value is generated uniquely on the server. */
export function suggestedProductSku(name: string, nameEn?: string | null) {
  const source = asciiSlug(name) ? name : (nameEn?.trim() || name);
  return source.trim() ? `WAH-${skuStem(source)}-${skuCounter(source)}` : `${SKU_SUGGESTED}-000`;
}

export function compact<T>(items: Array<T | null | undefined>) {
  return items.filter(Boolean) as T[];
}

export function absoluteUrl(path = "") {
  const appUrl = process.env.APP_URL || "http://localhost:3000";
  try {
    const url = new URL(path);
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
  } catch {
    // Resolve relative paths against the storefront URL below.
  }
  return new URL(path.startsWith("/") ? path : `/${path}`, appUrl).toString();
}

export const PASSWORD_RESET_WHATSAPP_NUMBER = "201205533212";

/** Builds a pre-filled WhatsApp support link for manual password resets. */
export function buildWhatsAppPasswordResetUrl(input: {
  identifier?: string;
  locale: "ar" | "en";
}) {
  const trimmed = input.identifier?.trim() ?? "";
  const isArabic = input.locale === "ar";
  const lines = isArabic
    ? [
        "مرحباً، أريد تغيير كلمة المرور لحسابي في متجر وهج.",
        ...(trimmed ? [`البريد الإلكتروني أو رقم الهاتف: ${trimmed}`] : []),
        "ممكن تحديد كلمة المرور الجديدة لي؟"
      ]
    : [
        "Hello, I would like to reset my Wahaj account password.",
        ...(trimmed ? [`Email or phone: ${trimmed}`] : []),
        "Could you please help me set a new password?"
      ];
  return `https://wa.me/${PASSWORD_RESET_WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
}
