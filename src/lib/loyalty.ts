import { LoyaltyClaimStatus, Prisma } from "@prisma/client";
import { cache } from "react";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";

export type LoyaltyCardTheme = "dark" | "cream";

export type LoyaltySettings = {
  enabled: boolean;
  initialStamps: number;
  targetStamps: number;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  rewardTitle: string;
  rewardDescAr: string;
  rewardDescEn: string;
  cardTheme: LoyaltyCardTheme;
};

export const defaultLoyaltySettings: LoyaltySettings = {
  enabled: true,
  initialStamps: 2,
  targetStamps: 12,
  titleAr: "كارت ولاء وهج",
  titleEn: "Wahaj Loyalty Card",
  subtitleAr: "أكمل 12 طلباً مكتمل التوصيل واحصل على شمعة سرية مفاجأة",
  subtitleEn: "Complete 12 delivered orders to unlock a surprise secret candle",
  rewardTitle: "Claim your secret candle",
  rewardDescAr: "شمعة سرية هتفاجئك لما توصلك",
  rewardDescEn: "A surprise secret candle awaits with your delivery",
  cardTheme: "dark"
};

const LOYALTY_SETTING_KEYS = {
  enabled: "loyaltyEnabled",
  initialStamps: "loyaltyInitialStamps",
  targetStamps: "loyaltyTargetStamps",
  titleAr: "loyaltyTitleAr",
  titleEn: "loyaltyTitleEn",
  subtitleAr: "loyaltySubtitleAr",
  subtitleEn: "loyaltySubtitleEn",
  rewardTitle: "loyaltyRewardTitle",
  rewardDescAr: "loyaltyRewardDescAr",
  rewardDescEn: "loyaltyRewardDescEn",
  cardTheme: "loyaltyCardTheme"
} as const;

export function parseLoyaltySettingsFromRows(
  rows: Array<{ key: string; value: unknown }>
): LoyaltySettings {
  const values = Object.fromEntries(rows.map((row) => [row.key, row.value]));

  const rawTargetVal = values[LOYALTY_SETTING_KEYS.targetStamps];
  const targetStamps =
    typeof rawTargetVal === "number" && rawTargetVal >= 2 && rawTargetVal <= 24
      ? Math.floor(rawTargetVal)
      : defaultLoyaltySettings.targetStamps;

  const rawInitialVal = values[LOYALTY_SETTING_KEYS.initialStamps];
  const rawInitial =
    typeof rawInitialVal === "number" && rawInitialVal >= 0
      ? Math.floor(rawInitialVal)
      : defaultLoyaltySettings.initialStamps;

  return {
    enabled:
      typeof values[LOYALTY_SETTING_KEYS.enabled] === "boolean"
        ? (values[LOYALTY_SETTING_KEYS.enabled] as boolean)
        : defaultLoyaltySettings.enabled,
    initialStamps: Math.min(rawInitial, targetStamps - 1),
    targetStamps,
    titleAr:
      typeof values[LOYALTY_SETTING_KEYS.titleAr] === "string" &&
      (values[LOYALTY_SETTING_KEYS.titleAr] as string).trim()
        ? (values[LOYALTY_SETTING_KEYS.titleAr] as string)
        : defaultLoyaltySettings.titleAr,
    titleEn:
      typeof values[LOYALTY_SETTING_KEYS.titleEn] === "string" &&
      (values[LOYALTY_SETTING_KEYS.titleEn] as string).trim()
        ? (values[LOYALTY_SETTING_KEYS.titleEn] as string)
        : defaultLoyaltySettings.titleEn,
    subtitleAr:
      typeof values[LOYALTY_SETTING_KEYS.subtitleAr] === "string" &&
      (values[LOYALTY_SETTING_KEYS.subtitleAr] as string).trim()
        ? (values[LOYALTY_SETTING_KEYS.subtitleAr] as string)
        : defaultLoyaltySettings.subtitleAr,
    subtitleEn:
      typeof values[LOYALTY_SETTING_KEYS.subtitleEn] === "string" &&
      (values[LOYALTY_SETTING_KEYS.subtitleEn] as string).trim()
        ? (values[LOYALTY_SETTING_KEYS.subtitleEn] as string)
        : defaultLoyaltySettings.subtitleEn,
    rewardTitle:
      typeof values[LOYALTY_SETTING_KEYS.rewardTitle] === "string" &&
      (values[LOYALTY_SETTING_KEYS.rewardTitle] as string).trim()
        ? (values[LOYALTY_SETTING_KEYS.rewardTitle] as string)
        : defaultLoyaltySettings.rewardTitle,
    rewardDescAr:
      typeof values[LOYALTY_SETTING_KEYS.rewardDescAr] === "string" &&
      (values[LOYALTY_SETTING_KEYS.rewardDescAr] as string).trim()
        ? (values[LOYALTY_SETTING_KEYS.rewardDescAr] as string)
        : defaultLoyaltySettings.rewardDescAr,
    rewardDescEn:
      typeof values[LOYALTY_SETTING_KEYS.rewardDescEn] === "string" &&
      (values[LOYALTY_SETTING_KEYS.rewardDescEn] as string).trim()
        ? (values[LOYALTY_SETTING_KEYS.rewardDescEn] as string)
        : defaultLoyaltySettings.rewardDescEn,
    cardTheme:
      values[LOYALTY_SETTING_KEYS.cardTheme] === "cream" ? "cream" : "dark"
  };
}

async function getLoyaltySettingsUncached(): Promise<LoyaltySettings> {
  const rows = await prisma.storeSetting.findMany({
    where: { key: { in: Object.values(LOYALTY_SETTING_KEYS) } }
  });
  return parseLoyaltySettingsFromRows(rows);
}

export const getLoyaltySettings = cache(getLoyaltySettingsUncached);

export async function upsertLoyaltySettings(settings: LoyaltySettings) {
  const entries: Array<[string, Prisma.InputJsonValue]> = [
    [LOYALTY_SETTING_KEYS.enabled, settings.enabled],
    [LOYALTY_SETTING_KEYS.initialStamps, settings.initialStamps],
    [LOYALTY_SETTING_KEYS.targetStamps, settings.targetStamps],
    [LOYALTY_SETTING_KEYS.titleAr, settings.titleAr],
    [LOYALTY_SETTING_KEYS.titleEn, settings.titleEn],
    [LOYALTY_SETTING_KEYS.subtitleAr, settings.subtitleAr],
    [LOYALTY_SETTING_KEYS.subtitleEn, settings.subtitleEn],
    [LOYALTY_SETTING_KEYS.rewardTitle, settings.rewardTitle],
    [LOYALTY_SETTING_KEYS.rewardDescAr, settings.rewardDescAr],
    [LOYALTY_SETTING_KEYS.rewardDescEn, settings.rewardDescEn],
    [LOYALTY_SETTING_KEYS.cardTheme, settings.cardTheme]
  ];

  await prisma.$transaction(
    entries.map(([key, value]) =>
      prisma.storeSetting.upsert({
        where: { key },
        update: { value },
        create: { key, value }
      })
    )
  );
}

export type CustomerLoyaltyView = {
  stamps: number;
  initialStamps: number;
  targetStamps: number;
  claimStatus: LoyaltyClaimStatus;
  cyclesCompleted: number;
  claimedAt: string | null;
  fulfilledAt: string | null;
  canClaim: boolean;
};

export function buildLoyaltyView(
  card: {
    stamps: number;
    targetStamps: number | null;
    claimStatus: LoyaltyClaimStatus;
    cyclesCompleted: number;
    claimedAt: Date | null;
    fulfilledAt: Date | null;
  } | null,
  settings: LoyaltySettings
): CustomerLoyaltyView {
  const effectiveTarget = card?.targetStamps ?? settings.targetStamps;
  const stamps = card ? Math.min(Math.max(card.stamps, 0), effectiveTarget) : settings.initialStamps;
  const claimStatus = card?.claimStatus ?? "NONE";
  return {
    stamps,
    initialStamps: settings.initialStamps,
    targetStamps: effectiveTarget,
    claimStatus,
    cyclesCompleted: card?.cyclesCompleted ?? 0,
    claimedAt: card?.claimedAt ? card.claimedAt.toISOString() : null,
    fulfilledAt: card?.fulfilledAt ? card.fulfilledAt.toISOString() : null,
    canClaim: stamps >= effectiveTarget && claimStatus === "NONE"
  };
}

export async function getOrCreateCustomerLoyaltyCard(
  userId: string,
  settingsInput?: LoyaltySettings
) {
  const settings = settingsInput ?? (await getLoyaltySettings());
  const existing = await prisma.loyaltyCard.findUnique({ where: { userId } });
  if (existing) {
    return buildLoyaltyView(existing, settings);
  }

  const created = await prisma.loyaltyCard.create({
    data: {
      userId,
      stamps: settings.initialStamps,
      events: {
        create: {
          type: "INITIAL",
          delta: settings.initialStamps,
          stampsAfter: settings.initialStamps,
          note: "Starter loyalty stamps"
        }
      }
    }
  });
  return buildLoyaltyView(created, settings);
}

export async function grantOrderDeliveryStampTx(
  tx: Prisma.TransactionClient,
  input: {
    orderId: string;
    userId: string | null;
    orderNumber: string;
    adminUserId: string;
    settings: LoyaltySettings;
  }
) {
  if (!input.settings.enabled || !input.userId) {
    return null;
  }

  // Atomic idempotency guard: only stamp an order once even under concurrent updates.
  const marked = await tx.order.updateMany({
    where: { id: input.orderId, loyaltyStampedAt: null },
    data: { loyaltyStampedAt: new Date() }
  });
  if (marked.count === 0) {
    return null;
  }

  const existing = await tx.loyaltyCard.findUnique({
    where: { userId: input.userId }
  });

  if (!existing) {
    const effectiveTarget = input.settings.targetStamps;
    const nextStamps = Math.min(effectiveTarget, input.settings.initialStamps + 1);
    const created = await tx.loyaltyCard.create({
      data: {
        userId: input.userId,
        stamps: nextStamps,
        events: {
          create: [
            {
              type: "INITIAL",
              delta: input.settings.initialStamps,
              stampsAfter: input.settings.initialStamps,
              note: "Starter loyalty stamps"
            },
            {
              type: "ORDER_DELIVERED",
              orderId: input.orderId,
              adminUserId: input.adminUserId,
              delta: nextStamps - input.settings.initialStamps,
              stampsAfter: nextStamps,
              note: `Order ${input.orderNumber} delivered`
            }
          ]
        }
      }
    });
    return created;
  }

  const effectiveTarget = existing.targetStamps ?? input.settings.targetStamps;

  // If the customer's previous reward was already fulfilled, roll them seamlessly
  // into a fresh loyalty cycle starting from initialStamps + 1.
  const isStartingFreshCycle = existing.claimStatus === "FULFILLED";
  const baseStamps = isStartingFreshCycle ? input.settings.initialStamps : existing.stamps;
  const nextStamps = Math.min(effectiveTarget, baseStamps + 1);
  const delta = nextStamps - existing.stamps;

  const updated = await tx.loyaltyCard.update({
    where: { id: existing.id },
    data: {
      stamps: nextStamps,
      ...(isStartingFreshCycle
        ? { claimStatus: "NONE", claimedAt: null, fulfilledAt: null }
        : {})
    }
  });

  await tx.loyaltyEvent.create({
    data: {
      cardId: existing.id,
      orderId: input.orderId,
      adminUserId: input.adminUserId,
      type: "ORDER_DELIVERED",
      delta,
      stampsAfter: nextStamps,
      note: `Order ${input.orderNumber} delivered`
    }
  });

  return updated;
}

export async function claimCustomerSecretCandle(userId: string) {
  const settings = await getLoyaltySettings();
  if (!settings.enabled) {
    throw new AppError("Loyalty program is currently paused.");
  }

  return prisma.$transaction(async (tx) => {
    let card = await tx.loyaltyCard.findUnique({ where: { userId } });
    if (!card) {
      card = await tx.loyaltyCard.create({
        data: {
          userId,
          stamps: settings.initialStamps
        }
      });
    }

    const effectiveTarget = card.targetStamps ?? settings.targetStamps;
    if (card.claimStatus === "CLAIMED") {
      throw new AppError("You have already claimed your secret candle.");
    }
    if (card.stamps < effectiveTarget || card.claimStatus !== "NONE") {
      throw new AppError("Collect all required stamps before claiming your secret candle.");
    }

    const updated = await tx.loyaltyCard.update({
      where: { id: card.id },
      data: {
        claimStatus: "CLAIMED",
        claimedAt: new Date()
      }
    });

    await tx.loyaltyEvent.create({
      data: {
        cardId: card.id,
        type: "REWARD_CLAIMED",
        delta: 0,
        stampsAfter: card.stamps,
        note: "Customer claimed secret candle reward"
      }
    });

    return buildLoyaltyView(updated, settings);
  });
}

export async function adminUpdateCustomerLoyaltyCard(input: {
  userId: string;
  adminUserId: string;
  stamps: number;
  targetStamps: number | null;
  claimStatus: LoyaltyClaimStatus;
  adminNote?: string | null;
  resetCycle?: boolean;
}) {
  const settings = await getLoyaltySettings();

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: input.userId },
      select: { id: true, name: true }
    });
    if (!user) throw new AppError("Customer account not found.");

    const existing = await tx.loyaltyCard.findUnique({
      where: { userId: input.userId }
    });

    const effectiveTarget = input.targetStamps ?? settings.targetStamps;
    const nextStamps = input.resetCycle
      ? settings.initialStamps
      : Math.min(Math.max(input.stamps, 0), effectiveTarget);

    const nextClaimStatus: LoyaltyClaimStatus = input.resetCycle ? "NONE" : input.claimStatus;
    const prevStamps = existing?.stamps ?? settings.initialStamps;
    const wasFulfilledBefore = existing?.claimStatus === "FULFILLED";
    const becomingFulfilled =
      !input.resetCycle && nextClaimStatus === "FULFILLED" && !wasFulfilledBefore;

    const now = new Date();
    const card = existing
      ? await tx.loyaltyCard.update({
          where: { id: existing.id },
          data: {
            stamps: nextStamps,
            targetStamps: input.targetStamps,
            claimStatus: nextClaimStatus,
            claimedAt:
              nextClaimStatus === "NONE"
                ? null
                : existing.claimedAt ?? now,
            fulfilledAt:
              nextClaimStatus === "FULFILLED"
                ? existing.fulfilledAt ?? now
                : null,
            cyclesCompleted: becomingFulfilled
              ? existing.cyclesCompleted + 1
              : existing.cyclesCompleted,
            adminNote: input.adminNote?.trim() || null
          }
        })
      : await tx.loyaltyCard.create({
          data: {
            userId: input.userId,
            stamps: nextStamps,
            targetStamps: input.targetStamps,
            claimStatus: nextClaimStatus,
            claimedAt: nextClaimStatus === "NONE" ? null : now,
            fulfilledAt: nextClaimStatus === "FULFILLED" ? now : null,
            cyclesCompleted: becomingFulfilled ? 1 : 0,
            adminNote: input.adminNote?.trim() || null
          }
        });

    await tx.loyaltyEvent.create({
      data: {
        cardId: card.id,
        adminUserId: input.adminUserId,
        type: input.resetCycle
          ? "CARD_RESET"
          : becomingFulfilled
            ? "REWARD_FULFILLED"
            : "ADMIN_ADJUST",
        delta: nextStamps - prevStamps,
        stampsAfter: nextStamps,
        note: input.resetCycle
          ? "Admin reset loyalty card for a new cycle"
          : input.adminNote?.trim() || "Updated by admin"
      }
    });

    await tx.auditLog.create({
      data: {
        adminUserId: input.adminUserId,
        action: input.resetCycle ? "LOYALTY_CARD_RESET" : "LOYALTY_CARD_UPDATED",
        entityType: "LoyaltyCard",
        entityId: card.id,
        metadata: {
          userId: input.userId,
          stamps: nextStamps,
          targetStamps: input.targetStamps,
          claimStatus: nextClaimStatus
        }
      }
    });

    return card;
  });
}
