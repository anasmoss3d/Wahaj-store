"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/app/actions/auth";
import { getCurrentUser, requireAdminApi } from "@/lib/auth";
import { safeErrorMessage } from "@/lib/errors";
import { getLocale } from "@/lib/i18n";
import {
  adminUpdateCustomerLoyaltyCard,
  claimCustomerSecretCandle,
  upsertLoyaltySettings
} from "@/lib/loyalty";
import { notifyTelegramSecretCandleClaimed } from "@/lib/notifications";
import { PERMISSIONS } from "@/lib/rbac";
import { assertSameOrigin } from "@/lib/security";
import { adminCustomerLoyaltySchema, loyaltySettingsSchema } from "@/lib/validators";

function strValue(formData: FormData, key: string) {
  const item = formData.get(key);
  return typeof item === "string" ? item : "";
}

async function msg(ar: string, en: string) {
  return (await getLocale()) === "ar" ? ar : en;
}

export async function claimSecretCandleAction(): Promise<ActionState> {
  try {
    await assertSameOrigin();
    const user = await getCurrentUser();
    if (!user) {
      return { error: await msg("يرجى تسجيل الدخول أولاً.", "Please sign in first.") };
    }

    const updated = await claimCustomerSecretCandle(user.id);
    await notifyTelegramSecretCandleClaimed({
      customerName: user.name,
      phone: user.phone,
      stamps: updated.stamps,
      targetStamps: updated.targetStamps
    }).catch(() => undefined);

    revalidatePath("/");
    revalidatePath("/account");
    revalidatePath("/admin/loyalty");

    return {
      success: await msg(
        "تم تأكيد طلب شمعتك السرية! هتتفاجئ بيها لما توصلك.",
        "Your secret candle reward has been claimed! A surprise awaits your delivery."
      )
    };
  } catch (error) {
    return {
      error: await safeErrorMessage(
        error,
        await msg("تعذر تفعيل المكافأة حالياً.", "Could not claim your reward right now.")
      )
    };
  }
}

export async function updateLoyaltySettingsAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    await assertSameOrigin();
    await requireAdminApi(PERMISSIONS.MARKETING_MANAGE);

    const parsed = loyaltySettingsSchema.parse({
      enabled: formData.get("enabled") === "on",
      initialStamps: strValue(formData, "initialStamps"),
      targetStamps: strValue(formData, "targetStamps"),
      titleAr: strValue(formData, "titleAr").trim(),
      titleEn: strValue(formData, "titleEn").trim(),
      subtitleAr: strValue(formData, "subtitleAr").trim(),
      subtitleEn: strValue(formData, "subtitleEn").trim(),
      rewardTitle: strValue(formData, "rewardTitle").trim(),
      rewardDescAr: strValue(formData, "rewardDescAr").trim(),
      rewardDescEn: strValue(formData, "rewardDescEn").trim(),
      cardTheme: strValue(formData, "cardTheme") === "cream" ? "cream" : "dark"
    });

    await upsertLoyaltySettings(parsed);

    revalidatePath("/");
    revalidatePath("/account");
    revalidatePath("/admin/loyalty");

    return {
      success: await msg("تم حفظ إعدادات كارت الولاء.", "Loyalty card settings saved.")
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { error: error.issues[0]?.message };
    }
    return {
      error: await safeErrorMessage(
        error,
        await msg("تعذر حفظ إعدادات كارت الولاء.", "Could not save loyalty settings.")
      )
    };
  }
}

export async function updateCustomerLoyaltyCardAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    await assertSameOrigin();
    const admin = await requireAdminApi(PERMISSIONS.MARKETING_MANAGE);

    const rawTarget = strValue(formData, "targetStamps").trim();
    const resetCycle = strValue(formData, "intent") === "reset";

    const parsed = adminCustomerLoyaltySchema.parse({
      userId: strValue(formData, "userId"),
      stamps: strValue(formData, "stamps"),
      targetStamps: rawTarget === "" ? null : rawTarget,
      claimStatus: strValue(formData, "claimStatus") || "NONE",
      adminNote: strValue(formData, "adminNote")
    });

    await adminUpdateCustomerLoyaltyCard({
      userId: parsed.userId,
      adminUserId: admin.id,
      stamps: parsed.stamps,
      targetStamps: parsed.targetStamps,
      claimStatus: parsed.claimStatus,
      adminNote: parsed.adminNote,
      resetCycle
    });

    revalidatePath("/");
    revalidatePath("/account");
    revalidatePath("/admin/loyalty");

    return {
      success: await msg(
        resetCycle ? "تم تصفير الكارت لدورة جديدة." : "تم تحديث كارت ولاء العميل.",
        resetCycle ? "Customer card reset for a new cycle." : "Customer loyalty card updated."
      )
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { error: error.issues[0]?.message };
    }
    return {
      error: await safeErrorMessage(
        error,
        await msg("تعذر تحديث كارت العميل.", "Could not update customer loyalty card.")
      )
    };
  }
}
