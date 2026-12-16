"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { claimSecretCandleAction } from "@/app/actions/loyalty";
import type { CustomerLoyaltyView, LoyaltySettings } from "@/lib/loyalty";
import type { Locale } from "@/lib/dictionary";
import { cn } from "@/lib/utils";

type LoyaltyCardProps = {
  locale: Locale;
  settings: LoyaltySettings;
  card: CustomerLoyaltyView;
  isGuest?: boolean;
  customerName?: string;
  compact?: boolean;
};

export function LoyaltyCard({
  locale,
  settings,
  card,
  isGuest = false,
  customerName,
  compact = false
}: LoyaltyCardProps) {
  const isArabic = locale === "ar";
  const isDark = settings.cardTheme === "dark";

  const [claimStatus, setClaimStatus] = useState(card.claimStatus);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const stamps = Math.min(Math.max(card.stamps, 0), card.targetStamps);
  const remaining = Math.max(0, card.targetStamps - stamps);
  const canClaimNow = !isGuest && stamps >= card.targetStamps && claimStatus === "NONE";

  const title = isArabic ? settings.titleAr : settings.titleEn;
  const subtitle = isArabic ? settings.subtitleAr : settings.subtitleEn;
  const rewardDesc = isArabic ? settings.rewardDescAr : settings.rewardDescEn;

  function handleClaim() {
    if (!canClaimNow || isPending) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await claimSecretCandleAction();
      if (result.error) {
        setFeedback({ type: "err", text: result.error });
        return;
      }
      setClaimStatus("CLAIMED");
      if (result.success) {
        setFeedback({ type: "ok", text: result.success });
      }
    });
  }

  return (
    <div
      dir={isArabic ? "rtl" : "ltr"}
      className={cn(
        "mx-auto w-full rounded-xl transition-colors",
        compact ? "max-w-[500px] p-2 sm:p-2.5" : "max-w-[520px] p-2.5 sm:p-3",
        isDark
          ? "bg-[#2C2826] text-[#FAF8F5] shadow-[0_18px_45px_-20px_rgba(22,20,18,0.45)]"
          : "border border-[#E5DDD0] bg-[#FAF8F5] text-[#1C1917] shadow-[0_16px_40px_-20px_rgba(28,25,23,0.14)]"
      )}
    >
      {/* Inner Hairline Frame (Boutique Loyalty Card Aesthetic) */}
      <div
        className={cn(
          "rounded-lg border px-4 py-4 sm:px-6 sm:py-5",
          isDark ? "border-white/25" : "border-[#1C1917]/25"
        )}
      >
        {/* Centered Header */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-2">
            <span
              className={cn(
                "h-px w-6",
                isDark ? "bg-white/25" : "bg-[#1C1917]/20"
              )}
            />
            <span
              className={cn(
                "text-[10px] font-medium",
                !isArabic && "uppercase tracking-[0.22em]",
                isDark ? "text-[#D6CEC2]" : "text-[#665E57]"
              )}
            >
              {isArabic ? "وهج للشموع" : "WAHAJ CANDLES"}
            </span>
            <span
              className={cn(
                "h-px w-6",
                isDark ? "bg-white/25" : "bg-[#1C1917]/20"
              )}
            />
          </div>

          <h3 className="font-editorial mt-1.5 text-2xl sm:text-[28px] font-black leading-tight">
            {title}
          </h3>

          <p
            className={cn(
              "mt-1 text-[11px] sm:text-xs font-light",
              !isArabic && "tracking-[0.04em]",
              isDark ? "text-[#E5DDD0]/85" : "text-[#5D5146]"
            )}
          >
            {customerName ? `${customerName} — ${subtitle}` : subtitle}
          </p>
        </div>

        {/* Circular Stamps Grid (2 rows of 6 on standard 12-stamp card) */}
        <div className="mt-4 grid grid-cols-6 gap-2 sm:gap-2.5">
          {Array.from({ length: card.targetStamps }, (_, idx) => {
            const slotNumber = idx + 1;
            const isStamped = slotNumber <= stamps;
            const isStarter = slotNumber <= card.initialStamps;
            const isFinal = slotNumber === card.targetStamps;

            if (isStamped) {
              return (
                <div
                  key={slotNumber}
                  title={
                    isStarter
                      ? isArabic
                        ? `ختم بداية (${slotNumber})`
                        : `Starter stamp (${slotNumber})`
                      : isArabic
                        ? `ختم وهج (${slotNumber})`
                        : `Wahaj stamp (${slotNumber})`
                  }
                  className={cn(
                    "relative mx-auto aspect-square w-full max-w-[54px] overflow-hidden rounded-full border bg-[#FAF2DB] p-0.5 transition-transform duration-300",
                    isFinal
                      ? "border-[#C7924D] ring-2 ring-[#C7924D]/40"
                      : isDark
                        ? "border-[#FAF2DB]/90"
                        : "border-[#187D6D]/80"
                  )}
                >
                  <Image
                    src="/brand/wahaj-loyalty-stamp.jpg"
                    alt={isArabic ? `ختم وهج ${slotNumber}` : `Wahaj stamp ${slotNumber}`}
                    width={96}
                    height={96}
                    className="h-full w-full rounded-full object-contain"
                  />
                </div>
              );
            }

            return (
              <div
                key={slotNumber}
                className={cn(
                  "mx-auto flex aspect-square w-full max-w-[54px] items-center justify-center rounded-full border text-center transition-colors",
                  isFinal
                    ? isDark
                      ? "border-white/70 bg-white/10 text-[#FAF8F5]"
                      : "border-[#1C1917]/75 bg-[#EDE6DC]/60 text-[#1C1917]"
                    : isDark
                      ? "border-white/45 bg-transparent text-white/65"
                      : "border-[#1C1917]/55 bg-white text-[#665E57]"
                )}
              >
                {isFinal ? (
                  <span className="px-1 text-[9px] sm:text-[10px] font-bold leading-tight">
                    {isArabic ? "شمعة سرية" : "SECRET"}
                  </span>
                ) : (
                  <span className="text-[11px] font-medium tabular-nums">
                    {slotNumber}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Minimalist Footer / Claim Action */}
        <div
          className={cn(
            "mt-4 border-t pt-3",
            isDark ? "border-white/15" : "border-[#1C1917]/15"
          )}
        >
          {isGuest ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
              <span className={isDark ? "text-[#E5DDD0]/85" : "text-[#5D5146]"}>
                {isArabic
                  ? `تبدأ بـ ${card.initialStamps} أختام جاهزة — ${stamps} / ${card.targetStamps}`
                  : `Starts with ${card.initialStamps} stamps ready — ${stamps} / ${card.targetStamps}`}
              </span>
              <Link
                href="/auth/login"
                className={cn(
                  "inline-flex items-center rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition",
                  isDark
                    ? "bg-[#FAF8F5] text-[#1C1917] hover:bg-[#EDE6DC]"
                    : "bg-[#1C1917] text-[#FAF8F5] hover:bg-[#302D2A]"
                )}
              >
                {isArabic ? "سجّل دخولك وابدأ التجميع" : "Sign in to collect"}
              </Link>
            </div>
          ) : claimStatus === "CLAIMED" ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#C7924D]">
                <Check size={14} aria-hidden />
                {isArabic
                  ? "تم تأكيد طلب الشمعة السرية، ستصلك مفاجأة مع شحنتك."
                  : "Secret candle claimed. A surprise awaits your delivery."}
              </span>
              <span className="font-semibold tabular-nums" dir="ltr">
                {stamps} / {card.targetStamps}
              </span>
            </div>
          ) : claimStatus === "FULFILLED" ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
              <span className={isDark ? "text-[#E5DDD0]" : "text-[#5D5146]"}>
                {isArabic
                  ? "تم تسليم الشمعة السرية. طلبك القادم يبدأ دورة جديدة."
                  : "Secret candle fulfilled. Your next delivered order starts a new card."}
              </span>
              <span className="font-semibold tabular-nums" dir="ltr">
                {stamps} / {card.targetStamps}
              </span>
            </div>
          ) : canClaimNow ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs">
                <p className="font-bold text-[#C7924D]">
                  {isArabic
                    ? `اكتملت ${card.targetStamps} خانة`
                    : `${card.targetStamps} stamps completed`}
                </p>
                <p className={cn("text-[11px]", isDark ? "text-[#E5DDD0]/85" : "text-[#5D5146]")}>
                  {rewardDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClaim}
                disabled={isPending}
                dir="ltr"
                className="inline-flex min-h-9 items-center gap-2 rounded-full bg-[#B85A2D] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#9E4A22] disabled:opacity-60"
              >
                {isPending ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
                <span>{settings.rewardTitle}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
              <span className={isDark ? "text-[#E5DDD0]/85" : "text-[#5D5146]"}>
                {isArabic
                  ? `متبقي ${remaining} ${remaining === 1 ? "طلب" : "طلبات"} مكتملة التوصيل للشمعة السرية`
                  : `${remaining} more delivered ${remaining === 1 ? "order" : "orders"} for your secret candle`}
              </span>
              <span className="font-semibold tabular-nums" dir="ltr">
                {stamps} / {card.targetStamps}
              </span>
            </div>
          )}

          {feedback ? (
            <p
              className={cn(
                "mt-2 text-[11px] font-medium",
                feedback.type === "ok" ? "text-[#C7924D]" : "text-red-400"
              )}
            >
              {feedback.text}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
