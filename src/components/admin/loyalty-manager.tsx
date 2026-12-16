"use client";

import { useActionState, useMemo, useState } from "react";
import { Gift, Minus, Plus, RotateCcw, Search, Sparkles } from "lucide-react";
import type { ActionState } from "@/app/actions/auth";
import { updateCustomerLoyaltyCardAction } from "@/app/actions/loyalty";
import { Button } from "@/components/ui/button";
import { FormMessage, SubmitButton } from "@/components/ui/form-message";
import { cn } from "@/lib/utils";

export type AdminLoyaltyCustomerRow = {
  userId: string;
  name: string;
  phone: string;
  email: string | null;
  deliveredOrdersCount: number;
  stamps: number;
  targetOverride: number | null;
  effectiveTarget: number;
  claimStatus: "NONE" | "CLAIMED" | "FULFILLED";
  cyclesCompleted: number;
  adminNote: string;
  claimedAtLabel: string | null;
};

type FilterKey = "all" | "claimed" | "ready" | "fulfilled";

function CustomerLoyaltyRowEditor({
  row,
  globalTarget,
  isArabic
}: {
  row: AdminLoyaltyCustomerRow;
  globalTarget: number;
  isArabic: boolean;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    updateCustomerLoyaltyCardAction,
    {}
  );
  const [stamps, setStamps] = useState(row.stamps);
  const [targetOverride, setTargetOverride] = useState(
    row.targetOverride !== null ? String(row.targetOverride) : ""
  );
  const [claimStatus, setClaimStatus] = useState<"NONE" | "CLAIMED" | "FULFILLED">(
    row.claimStatus
  );
  const [adminNote, setAdminNote] = useState(row.adminNote);

  const parsedTarget =
    targetOverride.trim() !== "" && Number.isFinite(Number(targetOverride))
      ? Math.min(24, Math.max(2, Math.floor(Number(targetOverride))))
      : globalTarget;
  const pct = Math.min(100, Math.round((stamps / parsedTarget) * 100));

  const statusBadge =
    claimStatus === "CLAIMED"
      ? {
          text: isArabic ? "طلب الشمعة السرية 🕯️" : "Claimed (Send Gift)",
          cls: "bg-[#B85A2D]/15 text-[#B85A2D] border-[#B85A2D]/30"
        }
      : claimStatus === "FULFILLED"
        ? {
            text: isArabic ? "تم تسليم الهدية ✓" : "Fulfilled ✓",
            cls: "bg-[#187D6D]/15 text-[#187D6D] border-[#187D6D]/30"
          }
        : stamps >= parsedTarget
          ? {
              text: isArabic ? "مكتمل وجاهز للمطالبة ✨" : "Ready to claim ✨",
              cls: "bg-[#C7924D]/20 text-[#9E4A22] border-[#C7924D]/40"
            }
          : {
              text: isArabic ? "قيد التجميع" : "Collecting",
              cls: "bg-[#FAF8F5] text-[#665E57] border-[#E5DDD0]"
            };

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-[#E5DDD0] bg-white p-4 sm:p-5 shadow-[0_12px_30px_-18px_rgba(28,25,23,0.08)] grid gap-4"
    >
      <input type="hidden" name="userId" value={row.userId} />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-editorial text-lg font-bold text-[#1C1917]">{row.name}</h3>
            <span className={cn("rounded-full border px-2.5 py-0.5 text-xs font-semibold", statusBadge.cls)}>
              {statusBadge.text}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#665E57]" dir="ltr">
            {row.phone}
            {row.email ? ` · ${row.email}` : ""} ·{" "}
            {isArabic
              ? `${row.deliveredOrdersCount} طلب مكتمل التوصيل`
              : `${row.deliveredOrdersCount} delivered orders`}
            {row.cyclesCompleted > 0
              ? isArabic
                ? ` · ${row.cyclesCompleted} دورات مكتملة`
                : ` · ${row.cyclesCompleted} cycles`
              : ""}
            {row.claimedAtLabel
              ? isArabic
                ? ` · طلب المكافأة: ${row.claimedAtLabel}`
                : ` · Claimed: ${row.claimedAtLabel}`
              : ""}
          </p>
        </div>

        <div className="flex items-center gap-2" dir="ltr">
          <button
            type="button"
            onClick={() => setStamps((s) => Math.max(0, s - 1))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DED7CB] bg-[#FAF8F5] text-[#1C1917] hover:bg-[#EDE6DC]"
            title={isArabic ? "إنقاص ختم" : "Decrease stamp"}
          >
            <Minus size={14} />
          </button>
          <span className="min-w-[68px] text-center font-editorial text-lg font-black tabular-nums text-[#B85A2D]">
            {stamps} / {parsedTarget}
          </span>
          <button
            type="button"
            onClick={() => setStamps((s) => Math.min(parsedTarget, s + 1))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#187D6D]/40 bg-[#187D6D] text-white hover:opacity-90"
            title={isArabic ? "إضافة ختم" : "Add stamp"}
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      {/* Mini progress bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EDE6DC]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#187D6D] to-[#C7924D] transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>

      <FormMessage error={state.error} success={state.success} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="grid gap-1 text-xs font-medium text-[#5D5146]">
          <span>{isArabic ? "عدد الأختام الحالي" : "Current stamps"}</span>
          <input
            type="number"
            name="stamps"
            min={0}
            max={24}
            value={stamps}
            onChange={(e) => setStamps(Math.max(0, Math.min(24, Number(e.target.value) || 0)))}
            dir="ltr"
            className="min-h-10 rounded-xl border border-[#DED7CB] bg-[#FAF8F5] px-3 text-sm text-[#1C1917] outline-none focus:border-[#B85A2D]"
          />
        </label>

        <label className="grid gap-1 text-xs font-medium text-[#5D5146]">
          <span>
            {isArabic
              ? `عدد خانات مخصص (افتراضي ${globalTarget})`
              : `Custom target (default ${globalTarget})`}
          </span>
          <input
            type="number"
            name="targetStamps"
            min={2}
            max={24}
            placeholder={String(globalTarget)}
            value={targetOverride}
            onChange={(e) => setTargetOverride(e.target.value)}
            dir="ltr"
            className="min-h-10 rounded-xl border border-[#DED7CB] bg-[#FAF8F5] px-3 text-sm text-[#1C1917] outline-none focus:border-[#B85A2D]"
          />
        </label>

        <label className="grid gap-1 text-xs font-medium text-[#5D5146]">
          <span>{isArabic ? "حالة الشمعة السرية" : "Secret candle status"}</span>
          <select
            name="claimStatus"
            value={claimStatus}
            onChange={(e) =>
              setClaimStatus(e.target.value as "NONE" | "CLAIMED" | "FULFILLED")
            }
            className="min-h-10 rounded-xl border border-[#DED7CB] bg-[#FAF8F5] px-3 text-sm text-[#1C1917] outline-none focus:border-[#B85A2D]"
          >
            <option value="NONE">{isArabic ? "قيد التجميع (NONE)" : "Collecting (NONE)"}</option>
            <option value="CLAIMED">
              {isArabic ? "تم الطلب — بانتظار الإرسال (CLAIMED)" : "Claimed — Pending Gift"}
            </option>
            <option value="FULFILLED">
              {isArabic ? "تم إرسال الشمعة (FULFILLED)" : "Fulfilled (Sent)"}
            </option>
          </select>
        </label>

        <label className="grid gap-1 text-xs font-medium text-[#5D5146]">
          <span>{isArabic ? "ملاحظة الأدمن" : "Admin note"}</span>
          <input
            type="text"
            name="adminNote"
            maxLength={300}
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
            placeholder={isArabic ? "مثلاً: تم إرفاق شمعة مسك سرية" : "e.g. Packed vanilla secret candle"}
            className="min-h-10 rounded-xl border border-[#DED7CB] bg-[#FAF8F5] px-3 text-sm text-[#1C1917] outline-none focus:border-[#B85A2D]"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <SubmitButton pendingLabel={isArabic ? "جاري الحفظ..." : "Saving..."}>
            {isArabic ? "حفظ تعديل العميل" : "Save customer card"}
          </SubmitButton>
          <Button
            type="submit"
            name="intent"
            value="reset"
            variant="outline"
            className="gap-1.5 text-xs"
          >
            <RotateCcw size={13} aria-hidden />
            {isArabic ? "تصفير لدورة جديدة" : "Reset cycle"}
          </Button>
        </div>
        {claimStatus === "CLAIMED" ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B85A2D]">
            <Gift size={14} aria-hidden />
            {isArabic
              ? "غيّر الحالة إلى FULFILLED بعد شحن الشمعة السرية"
              : "Switch to FULFILLED once the secret candle ships"}
          </span>
        ) : null}
      </div>
    </form>
  );
}

export function LoyaltyCustomerManager({
  customers,
  globalTarget,
  isArabic
}: {
  customers: AdminLoyaltyCustomerRow[];
  globalTarget: number;
  isArabic: boolean;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      if (filter === "claimed" && c.claimStatus !== "CLAIMED") return false;
      if (
        filter === "ready" &&
        !(c.stamps >= c.effectiveTarget && c.claimStatus === "NONE")
      ) {
        return false;
      }
      if (filter === "fulfilled" && c.claimStatus !== "FULFILLED") return false;

      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.email ?? "").toLowerCase().includes(q)
      );
    });
  }, [customers, filter, query]);

  const filterTabs: Array<{ key: FilterKey; label: string }> = [
    { key: "all", label: isArabic ? "الكل" : "All" },
    { key: "claimed", label: isArabic ? "طلبات الشمعة السرية" : "Claimed Gifts" },
    { key: "ready", label: isArabic ? "وصل للهدف" : "Ready to Claim" },
    { key: "fulfilled", label: isArabic ? "تم تسليمها" : "Fulfilled" }
  ];

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5DDD0] bg-white p-4 shadow-[0_12px_30px_-18px_rgba(28,25,23,0.08)]">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            size={16}
            className="pointer-events-none absolute top-1/2 start-3.5 -translate-y-1/2 text-[#8C827A]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isArabic
                ? "ابحث بالاسم أو الهاتف أو البريد..."
                : "Search by customer name, phone, or email..."
            }
            className="min-h-10 w-full rounded-full border border-[#DED7CB] bg-[#FAF8F5] ps-10 pe-4 text-sm text-[#1C1917] outline-none focus:border-[#B85A2D]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {filterTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                filter === tab.key
                  ? "bg-[#1C1917] text-white"
                  : "border border-[#E5DDD0] bg-[#FAF8F5] text-[#5D5146] hover:bg-[#EDE6DC]"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length ? (
        <div className="grid gap-4">
          {filtered.map((row) => (
            <CustomerLoyaltyRowEditor
              key={`${row.userId}-${row.stamps}-${row.claimStatus}-${row.targetOverride ?? "g"}`}
              row={row}
              globalTarget={globalTarget}
              isArabic={isArabic}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#DED7CB] bg-white p-8 text-center text-sm text-[#78716C]">
          <Sparkles className="mx-auto mb-2 text-[#C7924D]" size={22} />
          {isArabic
            ? "لا يوجد عملاء مطابقون لهذا الفلتر حالياً."
            : "No customers match this filter right now."}
        </div>
      )}
    </section>
  );
}
