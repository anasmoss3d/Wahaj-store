"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, Flame, Gift, Loader2, Sparkles } from "lucide-react";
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
  const progressPct = Math.min(100, Math.round((stamps / card.targetStamps) * 100));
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
        "relative overflow-hidden rounded-3xl border transition-colors",
        compact ? "p-5 sm:p-6" : "p-6 sm:p-8",
        isDark
          ? "border-[#2E2925] bg-[#161412] text-[#F7F4EE] shadow-[0_24px_60px_-20px_rgba(22,20,18,0.45)]"
          : "border-[#DFD6C7] bg-[#F7F4EE] text-[#1C1917] shadow-[0_18px_50px_-15px_rgba(28,25,23,0.12)]"
      )}
    >
      {/* Subtle warm radial accent */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute -top-24 -end-24 h-56 w-56 rounded-full blur-3xl",
          isDark ? "bg-[#C7924D]/15" : "bg-[#187D6D]/10"
        )}
      />

      {/* Card Header */}
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-12 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#C7924D]/50 bg-[#FAF2DB] p-1 shadow-sm">
            <Image
              src="/brand/wahaj-loyalty-stamp.jpg"
              alt="Wahaj Candles"
              width={112}
              height={80}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-editorial text-xl sm:text-2xl font-black tracking-tight">
                {title}
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#C7924D]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#C7924D]">
                <Sparkles size={11} aria-hidden />
                WAHAJ CLUB
              </span>
            </div>
            <p
              className={cn(
                "mt-0.5 text-xs sm:text-sm font-light",
                isDark ? "text-[#D6CEC2]" : "text-[#665E57]"
              )}
            >
              {customerName
                ? isArabic
                  ? `${customerName} · ${subtitle}`
                  : `${customerName} · ${subtitle}`
                : subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0" dir="ltr">
          {card.cyclesCompleted > 0 ? (
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-[11px] font-medium",
                isDark ? "bg-white/10 text-[#E5DDD0]" : "bg-[#E5DDD0] text-[#5D5146]"
              )}
            >
              ×{card.cyclesCompleted} 🕯️
            </span>
          ) : null}
          <span className="font-editorial text-xl sm:text-2xl font-black tabular-nums text-[#C7924D]">
            {stamps} / {card.targetStamps}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div
        className={cn(
          "relative mt-4 h-2 w-full overflow-hidden rounded-full",
          isDark ? "bg-white/10" : "bg-[#E5DDD0]"
        )}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#187D6D] via-[#B85A2D] to-[#C7924D] transition-all duration-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Stamp Slots Grid */}
      <div className="relative mt-5 grid grid-cols-4 gap-2.5 sm:grid-cols-6 sm:gap-3">
        {Array.from({ length: card.targetStamps }, (_, idx) => {
          const slotNumber = idx + 1;
          const isStamped = slotNumber <= stamps;
          const isStarter = slotNumber <= card.initialStamps;
          const isFinal = slotNumber === card.targetStamps;

          if (isStamped) {
            return (
              <div
                key={slotNumber}
                className={cn(
                  "relative flex h-16 sm:h-[74px] flex-col items-center justify-center rounded-2xl border-2 p-1.5 transition-transform duration-300",
                  isFinal
                    ? "border-[#C7924D] bg-[#FAF2DB] shadow-[0_0_20px_rgba(199,146,77,0.45)]"
                    : "border-[#187D6D] bg-[#FAF2DB] shadow-sm"
                )}
              >
                <Image
                  src="/brand/wahaj-loyalty-stamp.jpg"
                  alt={isArabic ? `ختم وهج رقم ${slotNumber}` : `Wahaj stamp ${slotNumber}`}
                  width={96}
                  height={66}
                  className="h-full w-full rounded-lg object-contain"
                />
                {isStarter ? (
                  <span className="absolute -top-2 end-1.5 rounded-full bg-[#187D6D] px-1.5 py-0.5 text-[10px] font-bold leading-none text-[#FAF2DB] shadow-sm">
                    {isArabic ? "هدية" : "Gift"}
                  </span>
                ) : null}
                {isFinal ? (
                  <span className="absolute -top-2 start-1.5 rounded-full bg-[#B85A2D] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white shadow-sm">
                    {slotNumber} ✨
                  </span>
                ) : null}
              </div>
            );
          }

          return (
            <div
              key={slotNumber}
              className={cn(
                "relative flex h-16 sm:h-[74px] flex-col items-center justify-center rounded-2xl border border-dashed transition-colors",
                isFinal
                  ? isDark
                    ? "border-[#C7924D]/60 bg-[#C7924D]/10 text-[#C7924D]"
                    : "border-[#B85A2D]/60 bg-[#B85A2D]/10 text-[#B85A2D]"
                  : isDark
                    ? "border-white/20 bg-white/[0.03] text-white/50"
                    : "border-[#CFC4B4] bg-white/65 text-[#8C827A]"
              )}
            >
              {isFinal ? (
                <>
                  <Flame size={18} className="text-[#C7924D]" aria-hidden />
                  <span className="mt-1 text-[11px] font-bold">
                    {isArabic ? `${slotNumber} · سرية` : `${slotNumber} · Secret`}
                  </span>
                </>
              ) : (
                <span className="text-xs font-bold tabular-nums">
                  {String(slotNumber).padStart(2, "0")}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer / Reward Action */}
      <div
        className={cn(
          "relative mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs sm:text-sm",
          isDark ? "border-white/10" : "border-[#E5DDD0]"
        )}
      >
        {isGuest ? (
          <>
            <div className={isDark ? "text-[#D6CEC2]" : "text-[#665E57]"}>
              {isArabic ? (
                <span>
                  ابدأ بـ <strong className="text-[#C7924D]">{card.initialStamps}</strong> ختم هدية جاهزين — ومع كل طلب يوصل لتم التوصيل يتزودلك ختم بلوجو وهج.
                </span>
              ) : (
                <span>
                  Start with <strong className="text-[#C7924D]">{card.initialStamps}</strong> starter stamps — earn +1 Wahaj stamp every time your order is delivered.
                </span>
              )}
            </div>
            <Link
              href="/auth/login"
              className="inline-flex min-h-10 items-center gap-2 rounded-full bg-gradient-to-r from-[#B85A2D] to-[#C7924D] px-5 py-2 text-xs font-bold text-white shadow-pill transition hover:opacity-95"
            >
              <Gift size={14} aria-hidden />
              {isArabic ? "سجّل دخولك واحفظ كارتك" : "Sign in to start collecting"}
            </Link>
          </>
        ) : claimStatus === "CLAIMED" ? (
          <>
            <div className="flex items-center gap-2 font-semibold text-[#187D6D]">
              <Check size={16} aria-hidden />
              <span>
                {isArabic
                  ? "تم تسجيل طلب الشمعة السرية! هتتفاجئ بيها لما توصلك."
                  : "Secret candle claimed! A surprise candle will arrive with your delivery."}
              </span>
            </div>
            <span className="rounded-full bg-[#187D6D]/15 px-3 py-1 text-xs font-bold text-[#187D6D]">
              {isArabic ? "قيد التجهيز 🕯️" : "Reward Confirmed 🕯️"}
            </span>
          </>
        ) : claimStatus === "FULFILLED" ? (
          <>
            <div className="flex items-center gap-2 font-semibold text-[#C7924D]">
              <Gift size={16} aria-hidden />
              <span>
                {isArabic
                  ? "تم تسليم شمعتك السرية! طلبك الجاي يبدأ دورة جديدة تلقائياً."
                  : "Your secret candle was fulfilled! Your next delivered order starts a new card."}
              </span>
            </div>
            <span className="rounded-full bg-[#C7924D]/15 px-3 py-1 text-xs font-bold text-[#C7924D]">
              {isArabic ? "مكتمل ✨" : "Fulfilled ✨"}
            </span>
          </>
        ) : canClaimNow ? (
          <>
            <div>
              <p className="font-bold text-[#C7924D]">
                {isArabic
                  ? `مبروك! أكملت ${card.targetStamps} ختماً 🎉`
                  : `Congratulations! You reached ${card.targetStamps} stamps 🎉`}
              </p>
              <p className={cn("text-xs", isDark ? "text-[#D6CEC2]" : "text-[#665E57]")}>
                {rewardDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={handleClaim}
              disabled={isPending}
              dir="ltr"
              className="inline-flex min-h-10 items-center gap-2 rounded-full bg-gradient-to-r from-[#B85A2D] to-[#C7924D] px-5 py-2 text-xs sm:text-sm font-bold text-white shadow-pill transition hover:opacity-95 disabled:opacity-60"
            >
              {isPending ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Gift size={15} aria-hidden />}
              <span>{settings.rewardTitle} 🕯️</span>
            </button>
          </>
        ) : (
          <>
            <span className={isDark ? "text-[#D6CEC2]" : "text-[#665E57]"}>
              {isArabic ? (
                <>
                  متبقي <strong className="text-[#C7924D]">{remaining}</strong>{" "}
                  {remaining === 1 ? "طلب مكتمل" : "طلبات مكتملة"} للحصول على شمعتك السرية
                </>
              ) : (
                <>
                  <strong className="text-[#C7924D]">{remaining}</strong> more delivered{" "}
                  {remaining === 1 ? "order" : "orders"} to unlock your secret candle
                </>
              )}
            </span>
            <span className={cn("text-xs", isDark ? "text-white/60" : "text-[#8C827A]")}>
              {isArabic ? "كل طلب تم توصيله = ختم بلوجو وهج" : "1 delivered order = 1 Wahaj stamp"}
            </span>
          </>
        )}
      </div>

      {feedback ? (
        <p
          className={cn(
            "relative mt-3 rounded-xl px-3.5 py-2 text-xs font-medium",
            feedback.type === "ok"
              ? "bg-[#187D6D]/15 text-[#187D6D]"
              : "bg-red-500/15 text-red-400"
          )}
        >
          {feedback.text}
        </p>
      ) : null}
    </div>
  );
}
