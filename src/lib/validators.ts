import { CouponType, OrderStatus, PaymentMethod } from "@prisma/client";
import { z } from "zod";
import { SKU_SUGGESTED } from "@/lib/utils";

const phoneRegex = /^(\+?2)?01[0125][0-9]{8}$/;
const hexRegex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function normalizeEgyptianPhone(phone: string) {
  const trimmed = phone.trim();
  if (trimmed.startsWith("+2")) return trimmed.slice(2);
  if (trimmed.startsWith("20") && trimmed.length === 12) return trimmed.slice(1);
  return trimmed;
}

const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .max(72, "Password must be at most 72 characters.")
  .refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "Password must be at most 72 bytes."
  );

export const idSchema = z.string().min(8).max(64);

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3)
    .max(190)
    .refine(
      (value) => z.string().email().safeParse(value).success || phoneRegex.test(value),
      "Enter a valid email or Egyptian mobile number."
    ),
  password: z.string().min(1).max(200)
});

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(phoneRegex, "Enter a valid Egyptian mobile number."),
  email: z.string().trim().email().max(190).optional().or(z.literal("")),
  password: strongPasswordSchema
});

export const resetPasswordRequestSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(190)
});

export const newsletterSubscribeSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(190)
    .transform(normalizeEmail),
  locale: z.enum(["ar", "en"]).default("ar")
});

export const resetPasswordConfirmSchema = z
  .object({
    token: z.string().trim().min(20).max(200),
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1).max(200)
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"]
  });

export const adminResetCustomerPasswordSchema = z
  .object({
    userId: idSchema,
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1).max(200)
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"]
  });

export const changeOwnPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required.").max(200),
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().min(1).max(200)
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"]
  });

export const adminChangeOwnPasswordSchema = changeOwnPasswordSchema;
export const customerChangePasswordSchema = changeOwnPasswordSchema;

export const addToCartSchema = z.object({
  productId: idSchema,
  productColorId: z
    .union([idSchema, z.null(), z.literal("")])
    .default(null)
    .transform((value) => (value === "" ? null : value)),
  productSizeId: z
    .union([idSchema, z.null(), z.literal("")])
    .default(null)
    .transform((value) => (value === "" ? null : value)),
  productAddonIds: z.array(idSchema).max(12).default([]),
  quantity: z.number().int().min(1).max(99)
});

export const cartQuantitySchema = z.object({
  quantity: z.number().int().min(1).max(99)
});

export const checkoutSchema = z.object({
  customerName: z.string().min(2).max(120),
  phone: z.string().regex(phoneRegex, "Enter a valid Egyptian mobile number."),
  whatsapp: z.string().regex(phoneRegex).optional().or(z.literal("")),
  email: z.string().email().optional().or(z.literal("")),
  governorate: z.string().min(2).max(80),
  city: z.string().min(2).max(80),
  fullAddress: z.string().min(8).max(500),
  building: z.string().max(120).optional().or(z.literal("")),
  notes: z.string().max(500).optional().or(z.literal("")),
  paymentMethod: z.nativeEnum(PaymentMethod).default("CASH_ON_DELIVERY")
});

export const categoryInputSchema = z.object({
  name: z.string().min(2).max(120),
  nameEn: z.string().max(120).optional().or(z.literal("")),
  slug: z.string().min(2).max(160),
  description: z.string().max(400).optional().or(z.literal("")),
  descriptionEn: z.string().max(400).optional().or(z.literal("")),
  imageUrl: z.string().url().optional().or(z.literal("")),
  active: z.boolean().default(true),
  sortOrder: z.number().int().default(0)
});

export const colorInputSchema = z.object({
  name: z.string().min(2).max(80),
  nameEn: z.string().max(80).optional().or(z.literal("")),
  hexCode: z.string().regex(hexRegex),
  active: z.boolean().default(true),
  sortOrder: z.number().int().default(0)
});

export const sizeInputSchema = z.object({
  name: z.string().min(2).max(80),
  nameEn: z.string().max(80).optional().or(z.literal("")),
  active: z.boolean().default(true),
  sortOrder: z.number().int().default(0)
});

export const addonInputSchema = z.object({
  name: z.string().min(2).max(120),
  nameEn: z.string().max(120).optional().or(z.literal("")),
  description: z.string().max(500).optional().or(z.literal("")),
  descriptionEn: z.string().max(500).optional().or(z.literal("")),
  price: z.coerce.number().min(0).max(999999),
  imageUrl: z.string().optional().or(z.literal("")),
  active: z.boolean().default(true),
  sortOrder: z.number().int().default(0)
});

export const adminProductSchema = z.object({
  name: z.string().min(2).max(160),
  nameEn: z.string().max(160).optional().or(z.literal("")),
  slug: z.string().max(180).optional(),
  description: z.string().min(12).max(4000),
  descriptionEn: z.string().max(4000).optional().or(z.literal("")),
  basePrice: z.coerce.number().min(1).max(999999),
  categoryId: idSchema,
  mainImage: z.string().min(1).max(500),
  // The SKU is generated from the product name on the server. The form only
  // sends the placeholder (or an older hand-written value), so accept both.
  sku: z
    .string()
    .max(80)
    .optional()
    .transform((value) => (value && value.trim() ? value.trim() : SKU_SUGGESTED)),
  stockQuantity: z.coerce.number().int().min(0).max(999999),
  active: z.boolean().default(false),
  featured: z.boolean().default(false),
  bestSeller: z.boolean().default(false),
  sortOrder: z.coerce.number().int().default(0),
  seoTitle: z.string().max(180).optional().or(z.literal("")),
  seoTitleEn: z.string().max(180).optional().or(z.literal("")),
  metaDescription: z.string().max(300).optional().or(z.literal("")),
  metaDescriptionEn: z.string().max(300).optional().or(z.literal("")),
  canonicalUrl: z.string().url().optional().or(z.literal("")),
  gallery: z
    .array(
      z.object({
        url: z.string().min(1).max(500),
        alt: z.string().max(180).optional().or(z.literal("")),
        altEn: z.string().max(180).optional().or(z.literal("")),
        sortOrder: z.coerce.number().int().default(0)
      })
    )
    .default([]),
  // Colors are optional: a product can publish with no color choices at all.
  colors: z
    .array(
      z.object({
        colorId: idSchema,
        additionalPrice: z.coerce.number().min(0).max(999999),
        imageUrl: z.string().min(1).max(500),
        active: z.boolean().default(true),
        sortOrder: z.coerce.number().int().default(0)
      })
    )
    .default([]),
  // Sizes are optional: a product can publish without sizes. When one or more
  // sizes are set, the customer MUST pick one (the size price becomes the
  // item's full price for that product).
  sizes: z
    .array(
      z.object({
        sizeId: idSchema,
        price: z.coerce.number().min(1).max(999999),
        active: z.boolean().default(true),
        sortOrder: z.coerce.number().int().default(0)
      })
    )
    .default([]),
  addonIds: z.array(idSchema).default([])
});

export const orderStatusInputSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  note: z.string().max(500).optional().or(z.literal(""))
});

const optionalDate = z
  .string()
  .max(40)
  .optional()
  .or(z.literal(""))
  .transform((value) => (value ? new Date(value) : undefined));

export const couponInputSchema = z
  .object({
    code: z.string().min(3).max(24),
    type: z.nativeEnum(CouponType),
    value: z.coerce.number().min(0.01).max(999999),
    minSubtotal: z.coerce.number().min(0).max(999999).default(0),
    maxUses: z.coerce.number().int().min(1).max(1000000).optional().or(z.literal("")),
    active: z.boolean().default(true),
    startsAt: optionalDate,
    endsAt: optionalDate
  })
  .refine((data) => (data.type === "PERCENT" ? data.value <= 100 : true), {
    message: "Percent coupons cannot exceed 100.",
    path: ["value"]
  });

export const couponApplySchema = z.object({
  code: z.string().min(1).max(32)
});

export const shippingRateInputSchema = z.object({
  governorate: z.string().min(2).max(80),
  rate: z.coerce.number().min(0).max(999999),
  active: z.boolean().default(true)
});

export const reviewInputSchema = z.object({
  productId: idSchema,
  name: z.string().min(2).max(80),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().max(120).optional().or(z.literal("")),
  body: z.string().min(4).max(1000)
});

export const wishlistInputSchema = z.object({
  productId: idSchema
});

export const orderCustomerEditSchema = z.object({
  customerName: z.string().min(2).max(120),
  phone: z.string().regex(phoneRegex, "Enter a valid Egyptian mobile number."),
  whatsapp: z.string().regex(phoneRegex).optional().or(z.literal("")),
  email: z.string().email().optional().or(z.literal("")),
  governorate: z.string().min(2).max(80),
  city: z.string().min(2).max(80),
  fullAddress: z.string().min(8).max(500),
  building: z.string().max(120).optional().or(z.literal("")),
  notes: z.string().max(500).optional().or(z.literal("")),
  internalNotes: z.string().max(1000).optional().or(z.literal(""))
});

export const orderItemEditSchema = z.object({
  itemId: idSchema,
  quantity: z.coerce.number().int().min(0).max(99)
});

export const storeSettingsSchema = z.object({
  shippingFlatRate: z.coerce.number().min(0).max(999999),
  freeShippingThreshold: z.coerce.number().min(0).max(999999).default(0),
  whatsappNumber: z.string().max(40).optional().or(z.literal("")),
  instapayHandle: z.string().max(120).optional().or(z.literal("")),
  instapayQrImage: z.string().max(500).optional().or(z.literal("")),
  instapayLink: z.string().url().max(500).optional().or(z.literal("")),
  telegramChatId: z.string().max(64).optional().or(z.literal("")),
  primaryColor: z.string().regex(hexRegex),
  secondaryColor: z.string().regex(hexRegex),
  heroImage: z.string().max(500).optional().or(z.literal("")),
  contactEmail: z.string().email().optional().or(z.literal(""))
});

export const loyaltySettingsSchema = z.object({
  enabled: z.boolean().default(true),
  initialStamps: z.coerce.number().int().min(0).max(20),
  targetStamps: z.coerce.number().int().min(2).max(24),
  titleAr: z.string().min(2).max(120),
  titleEn: z.string().min(2).max(120),
  subtitleAr: z.string().min(2).max(240),
  subtitleEn: z.string().min(2).max(240),
  rewardTitle: z.string().min(2).max(120),
  rewardDescAr: z.string().min(2).max(240),
  rewardDescEn: z.string().min(2).max(240),
  cardTheme: z.enum(["dark", "cream"]).default("dark")
}).refine((data) => data.initialStamps < data.targetStamps, {
  message: "Initial stamps must be less than target stamps.",
  path: ["initialStamps"]
});

export const adminCustomerLoyaltySchema = z.object({
  userId: idSchema,
  stamps: z.coerce.number().int().min(0).max(24),
  targetStamps: z
    .union([z.coerce.number().int().min(2).max(24), z.literal(""), z.null()])
    .optional()
    .transform((v) => (typeof v === "number" && Number.isFinite(v) ? v : null)),
  claimStatus: z.enum(["NONE", "CLAIMED", "FULFILLED"]).default("NONE"),
  adminNote: z.string().max(300).optional().or(z.literal(""))
});
