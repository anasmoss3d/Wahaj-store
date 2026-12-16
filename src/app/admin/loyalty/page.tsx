import { Award, CheckCircle2, Gift, Sparkles, Users } from "lucide-react";
import { updateLoyaltySettingsAction } from "@/app/actions/loyalty";
import { ActionForm } from "@/components/admin/action-form";
import { KpiGrid } from "@/components/admin/admin-insights";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  LoyaltyCustomerManager,
  type AdminLoyaltyCustomerRow
} from "@/components/admin/loyalty-manager";
import { Field, Input } from "@/components/ui/input";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/datetime";
import { prisma } from "@/lib/db";
import { getLocale } from "@/lib/i18n";
import { buildLoyaltyView, getLoyaltySettings } from "@/lib/loyalty";
import { PERMISSIONS } from "@/lib/rbac";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminLoyaltyPage() {
  await requireAdmin(PERMISSIONS.MARKETING_MANAGE);

  const [locale, settings, users, deliveredGroups] = await Promise.all([
    getLocale(),
    getLoyaltySettings(),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        loyaltyCard: true
      }
    }),
    prisma.order.groupBy({
      by: ["userId"],
      where: { status: "DELIVERED", userId: { not: null } },
      _count: { id: true }
    })
  ]);

  const isArabic = locale === "ar";
  const deliveredMap = new Map(
    deliveredGroups
      .filter((row): row is { userId: string; _count: { id: number } } => Boolean(row.userId))
      .map((row) => [row.userId, row._count.id])
  );

  const rows: AdminLoyaltyCustomerRow[] = users.map((user) => {
    const view = buildLoyaltyView(user.loyaltyCard, settings);
    return {
      userId: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      deliveredOrdersCount: deliveredMap.get(user.id) ?? 0,
      stamps: view.stamps,
      targetOverride: user.loyaltyCard?.targetStamps ?? null,
      effectiveTarget: view.targetStamps,
      claimStatus: view.claimStatus,
      cyclesCompleted: view.cyclesCompleted,
      adminNote: user.loyaltyCard?.adminNote ?? "",
      claimedAtLabel: user.loyaltyCard?.claimedAt
        ? formatDate(user.loyaltyCard.claimedAt, locale)
        : null
    };
  });

  // Sort claimed gifts first so admin immediately sees pending secret candles!
  rows.sort((a, b) => {
    const rank = (r: AdminLoyaltyCustomerRow) =>
      r.claimStatus === "CLAIMED"
        ? 0
        : r.stamps >= r.effectiveTarget && r.claimStatus === "NONE"
          ? 1
          : 2;
    return rank(a) - rank(b) || b.stamps - a.stamps;
  });

  const claimedCount = rows.filter((r) => r.claimStatus === "CLAIMED").length;
  const fulfilledCount = rows.reduce((sum, r) => sum + r.cyclesCompleted, 0);
  const totalStamps = rows.reduce((sum, r) => sum + r.stamps, 0);

  return (
    <AdminShell>
      <div>
        <p
          className={cn(
            "text-[11px] text-[#8C7A6B] font-medium mb-1",
            !isArabic && "uppercase tracking-[0.2em]"
          )}
        >
          {isArabic ? "برنامج الولاء" : "LOYALTY PROGRAM"}
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-black text-[#1C1917]">
          {isArabic ? "إدارة كارت الولاء والشمعة السرية" : "Loyalty Card & Secret Candle"}
        </h1>
        <p className="mt-2 text-sm text-[#665E57] font-light">
          {isArabic
            ? "تحكم في إعدادات كارت الولاء على الموقع وعدّل أختام كل عميل ومتابعة طلبات الشمعة السرية."
            : "Configure the storefront loyalty card and adjust individual customer stamps or secret candle claims."}
        </p>
      </div>

      <KpiGrid
        items={[
          {
            key: "members",
            label: isArabic ? "إجمالي العملاء" : "Total Customers",
            value: rows.length,
            tone: "charcoal",
            icon: <Users size={15} aria-hidden />
          },
          {
            key: "claimed",
            label: isArabic ? "طلبات شمعة سرية معلقة" : "Pending Secret Candles",
            value: claimedCount,
            tone: "terracotta",
            icon: <Gift size={15} aria-hidden />
          },
          {
            key: "fulfilled",
            label: isArabic ? "شمعات سرية تم تسليمها" : "Fulfilled Rewards",
            value: fulfilledCount,
            tone: "sage",
            icon: <CheckCircle2 size={15} aria-hidden />
          },
          {
            key: "stamps",
            label: isArabic ? "إجمالي الأختام النشطة" : "Active Stamps",
            value: totalStamps,
            tone: "gold",
            icon: <Award size={15} aria-hidden />
          }
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-[400px_1fr] items-start">
        <section className="grid gap-3">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-[#B85A2D]" aria-hidden />
            <h2 className="font-editorial text-xl font-black text-[#1C1917]">
              {isArabic ? "إعدادات الكارت العامة" : "Global Card Settings"}
            </h2>
          </div>

          <ActionForm
            action={updateLoyaltySettingsAction}
            submitLabel={isArabic ? "حفظ إعدادات الكارت" : "Save card settings"}
          >
            <label className="flex items-center justify-between gap-3 rounded-xl border border-[#EDE8E0] bg-[#FAF8F5] px-3.5 py-2.5 text-sm font-medium text-[#1C1917]">
              <span>{isArabic ? "تفعيل كارت الولاء في الموقع" : "Enable loyalty card on storefront"}</span>
              <input
                type="checkbox"
                name="enabled"
                defaultChecked={settings.enabled}
                className="h-4 w-4 accent-[#B85A2D]"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={isArabic ? "أختام البداية (هدية)" : "Starter stamps"}>
                <Input
                  type="number"
                  name="initialStamps"
                  min={0}
                  max={20}
                  defaultValue={settings.initialStamps}
                  dir="ltr"
                  required
                />
              </Field>

              <Field label={isArabic ? "عدد الخانات المطلوب" : "Target stamps"}>
                <Input
                  type="number"
                  name="targetStamps"
                  min={2}
                  max={24}
                  defaultValue={settings.targetStamps}
                  dir="ltr"
                  required
                />
              </Field>
            </div>

            <Field label={isArabic ? "ستايل الكارت" : "Card visual style"}>
              <select
                name="cardTheme"
                defaultValue={settings.cardTheme}
                className="min-h-11 w-full rounded-xl border border-[#DED7CB] bg-[#FAF8F5] px-3.5 text-sm text-[#1C1917] outline-none focus:border-[#B85A2D]"
              >
                <option value="dark">
                  {isArabic ? "داكن فاخر (Dark Espresso)" : "Dark Espresso Luxury"}
                </option>
                <option value="cream">
                  {isArabic ? "كريمي دافئ (Warm Cream)" : "Warm Stone Cream"}
                </option>
              </select>
            </Field>

            <Field label={isArabic ? "عنوان الكارت (عربي)" : "Card title (Arabic)"}>
              <Input name="titleAr" defaultValue={settings.titleAr} required />
            </Field>

            <Field label={isArabic ? "عنوان الكارت (English)" : "Card title (English)"}>
              <Input name="titleEn" defaultValue={settings.titleEn} dir="ltr" required />
            </Field>

            <Field label={isArabic ? "الوصف المختصر (عربي)" : "Subtitle (Arabic)"}>
              <Input name="subtitleAr" defaultValue={settings.subtitleAr} required />
            </Field>

            <Field label={isArabic ? "الوصف المختصر (English)" : "Subtitle (English)"}>
              <Input name="subtitleEn" defaultValue={settings.subtitleEn} dir="ltr" required />
            </Field>

            <Field label={isArabic ? "نص زر المكافأة" : "Reward CTA label"}>
              <Input name="rewardTitle" defaultValue={settings.rewardTitle} dir="ltr" required />
            </Field>

            <Field label={isArabic ? "وصف الشمعة السرية (عربي)" : "Secret candle message (Arabic)"}>
              <Input name="rewardDescAr" defaultValue={settings.rewardDescAr} required />
            </Field>

            <Field label={isArabic ? "وصف الشمعة السرية (English)" : "Secret candle message (English)"}>
              <Input name="rewardDescEn" defaultValue={settings.rewardDescEn} dir="ltr" required />
            </Field>
          </ActionForm>
        </section>

        <section className="grid gap-3">
          <div className="flex items-center gap-2">
            <Gift size={16} className="text-[#187D6D]" aria-hidden />
            <h2 className="font-editorial text-xl font-black text-[#1C1917]">
              {isArabic ? "كروت العملاء (تعديل لكل عميل)" : "Customer Loyalty Cards"}
            </h2>
          </div>

          <LoyaltyCustomerManager
            customers={rows}
            globalTarget={settings.targetStamps}
            isArabic={isArabic}
          />
        </section>
      </div>
    </AdminShell>
  );
}
