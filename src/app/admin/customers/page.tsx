import { ShoppingBag, UserCheck, Users } from "lucide-react";
import { KpiGrid } from "@/components/admin/admin-insights";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  type AdminCustomerSummary,
  CustomerPasswordManager
} from "@/components/admin/customer-password-manager";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/datetime";
import { prisma } from "@/lib/db";
import { getAdminDictionary, getLocale } from "@/lib/i18n";
import { PERMISSIONS } from "@/lib/rbac";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  await requireAdmin(PERMISSIONS.ADMINS_MANAGE);

  const [locale, dict, users] = await Promise.all([
    getLocale(),
    getAdminDictionary(),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        status: true,
        createdAt: true,
        _count: { select: { orders: true } }
      }
    })
  ]);

  const isArabic = locale === "ar";
  const c = dict.customers;

  const summaries: AdminCustomerSummary[] = users.map((user) => ({
    id: user.id,
    name: user.name,
    phone: user.phone,
    email: user.email,
    status: user.status,
    ordersCount: user._count.orders,
    createdAtLabel: formatDate(user.createdAt, locale)
  }));

  const activeCount = users.filter((user) => user.status === "ACTIVE").length;
  const withOrdersCount = users.filter((user) => user._count.orders > 0).length;

  return (
    <AdminShell>
      <div>
        <p
          className={cn(
            "text-[11px] text-[#8C7A6B] font-medium mb-1",
            !isArabic && "uppercase tracking-[0.2em]"
          )}
        >
          {c.kicker}
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-black text-[#1C1917]">
          {c.title}
        </h1>
        <p className="mt-2 text-sm text-[#665E57] font-light">{c.subtitle}</p>
      </div>

      <KpiGrid
        items={[
          {
            key: "total",
            label: c.insights.totalCustomers,
            value: users.length,
            tone: "charcoal",
            icon: <Users size={15} aria-hidden />
          },
          {
            key: "active",
            label: c.insights.activeAccounts,
            value: activeCount,
            tone: "sage",
            icon: <UserCheck size={15} aria-hidden />
          },
          {
            key: "withOrders",
            label: c.insights.withOrders,
            value: withOrdersCount,
            tone: "terracotta",
            icon: <ShoppingBag size={15} aria-hidden />
          }
        ]}
      />

      <CustomerPasswordManager customers={summaries} />
    </AdminShell>
  );
}
