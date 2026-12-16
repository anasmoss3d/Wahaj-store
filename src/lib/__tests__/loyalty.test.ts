import { describe, expect, it } from "vitest";
import {
  buildLoyaltyView,
  defaultLoyaltySettings,
  parseLoyaltySettingsFromRows
} from "@/lib/loyalty";
import { adminCustomerLoyaltySchema, loyaltySettingsSchema } from "@/lib/validators";

describe("loyalty settings and view helpers", () => {
  it("falls back to default 2/12 secret candle settings when no rows exist", () => {
    const settings = parseLoyaltySettingsFromRows([]);
    expect(settings.enabled).toBe(true);
    expect(settings.initialStamps).toBe(2);
    expect(settings.targetStamps).toBe(12);
    expect(settings.rewardTitle).toBe("Claim your secret candle");
    expect(settings.cardTheme).toBe("dark");
  });

  it("clamps starter stamps below custom target stamps", () => {
    const settings = parseLoyaltySettingsFromRows([
      { key: "loyaltyInitialStamps", value: 15 },
      { key: "loyaltyTargetStamps", value: 10 },
      { key: "loyaltyCardTheme", value: "cream" }
    ]);
    expect(settings.targetStamps).toBe(10);
    expect(settings.initialStamps).toBe(9);
    expect(settings.cardTheme).toBe("cream");
  });

  it("builds guest starter view with 2 pre-stamped slots and canClaim=false", () => {
    const view = buildLoyaltyView(null, defaultLoyaltySettings);
    expect(view.stamps).toBe(2);
    expect(view.targetStamps).toBe(12);
    expect(view.canClaim).toBe(false);
    expect(view.claimStatus).toBe("NONE");
  });

  it("enables canClaim only when stamps reach effective target and claimStatus is NONE", () => {
    const ready = buildLoyaltyView(
      {
        stamps: 12,
        targetStamps: null,
        claimStatus: "NONE",
        cyclesCompleted: 0,
        claimedAt: null,
        fulfilledAt: null
      },
      defaultLoyaltySettings
    );
    expect(ready.canClaim).toBe(true);

    const alreadyClaimed = buildLoyaltyView(
      {
        stamps: 12,
        targetStamps: null,
        claimStatus: "CLAIMED",
        cyclesCompleted: 0,
        claimedAt: new Date(),
        fulfilledAt: null
      },
      defaultLoyaltySettings
    );
    expect(alreadyClaimed.canClaim).toBe(false);
  });

  it("validates loyalty settings and per-customer override schemas", () => {
    expect(() =>
      loyaltySettingsSchema.parse({
        enabled: true,
        initialStamps: 12,
        targetStamps: 12,
        titleAr: "كارت وهج",
        titleEn: "Wahaj Card",
        subtitleAr: "وصف",
        subtitleEn: "Subtitle",
        rewardTitle: "Claim your secret candle",
        rewardDescAr: "وصف المكافأة",
        rewardDescEn: "Reward desc",
        cardTheme: "dark"
      })
    ).toThrow();

    const parsedCustomer = adminCustomerLoyaltySchema.parse({
      userId: "user_123",
      stamps: 7,
      targetStamps: "",
      claimStatus: "NONE",
      adminNote: "VIP customer"
    });
    expect(parsedCustomer.targetStamps).toBeNull();
    expect(parsedCustomer.stamps).toBe(7);
  });
});
