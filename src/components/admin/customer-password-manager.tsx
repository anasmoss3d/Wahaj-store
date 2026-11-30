"use client";

import { useActionState, useMemo, useState } from "react";
import { KeyRound, Search, UserCheck } from "lucide-react";
import { resetCustomerPasswordByAdminAction } from "@/app/actions/admin";
import { useAdminI18n } from "@/components/admin/admin-i18n-context";
import { PasswordInput } from "@/components/storefront/auth/password-input";
import { FormMessage, SubmitButton } from "@/components/ui/form-message";
import { Field, Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type AdminCustomerSummary = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  status: "ACTIVE" | "DISABLED";
  ordersCount: number;
  createdAtLabel: string;
};

export function CustomerPasswordManager({
  customers
}: {
  customers: AdminCustomerSummary[];
}) {
  const { dict } = useAdminI18n();
  const c = dict.customers;

  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(customers[0]?.id ?? "");
  const [state, action] = useActionState(resetCustomerPasswordByAdminAction, {});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((customer) => {
      return (
        customer.name.toLowerCase().includes(q) ||
        customer.phone.toLowerCase().includes(q) ||
        (customer.email ?? "").toLowerCase().includes(q)
      );
    });
  }, [customers, query]);

  const selectedCustomer = useMemo(
    () => customers.find((item) => item.id === selectedId) ?? null,
    [customers, selectedId]
  );

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:items-start">
      <form
        action={action}
        className="grid min-w-0 gap-4 rounded-2xl border border-[#E5DDD0] bg-white p-5 sm:p-6 shadow-[0_16px_38px_-18px_rgba(28,25,23,0.08)]"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#FAF8F5] border border-[#EDE8E0] text-[#B85A2D]">
            <KeyRound size={17} aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="font-editorial text-lg font-bold text-[#1C1917]">
              {c.updateSubmit}
            </h2>
          </div>
        </div>

        <FormMessage error={state.error} success={state.success} />

        <Field label={c.selectCustomerLabel}>
          <select
            className="min-h-11 w-full min-w-0 rounded-xl border border-[#DED7CB] bg-white px-4 text-sm text-[#1C1917] outline-none transition-all focus:border-[#B85A2D] focus:ring-2 focus:ring-[#B85A2D]/20"
            name="userId"
            value={selectedId}
            onChange={(event) => setSelectedId(event.target.value)}
            required
          >
            {customers.length === 0 ? (
              <option value="">{c.empty}</option>
            ) : (
              <>
                <option value="" disabled>
                  {c.selectCustomerPlaceholder}
                </option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name} · {customer.phone}
                    {customer.email ? ` (${customer.email})` : ""}
                  </option>
                ))}
              </>
            )}
          </select>
        </Field>

        {selectedCustomer ? (
          <div className="rounded-xl border border-[#EDE8E0] bg-[#FAF8F5] px-4 py-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#1C1917]">
                {selectedCustomer.name}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
                  selectedCustomer.status === "ACTIVE"
                    ? "bg-[#E7ECE5] text-[#2F463B]"
                    : "bg-red-50 text-red-700"
                )}
              >
                <UserCheck size={12} aria-hidden />
                {selectedCustomer.status === "ACTIVE"
                  ? c.statusActive
                  : c.statusDisabled}
              </span>
            </div>
            <p className="mt-1 text-[#57534E]" dir="ltr">
              {selectedCustomer.phone}
              {selectedCustomer.email ? ` · ${selectedCustomer.email}` : ""}
            </p>
          </div>
        ) : null}

        <Field label={c.newPasswordLabel} hint={c.passwordHint}>
          <PasswordInput
            name="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            showLabel={c.showPassword}
            hideLabel={c.hidePassword}
            required
          />
        </Field>

        <Field label={c.confirmPasswordLabel}>
          <PasswordInput
            name="confirmPassword"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            showLabel={c.showPassword}
            hideLabel={c.hidePassword}
            required
          />
        </Field>

        <SubmitButton
          className="w-full"
          pendingLabel={dict.common.saving}
        >
          {c.updateSubmit}
        </SubmitButton>
      </form>

      <div className="grid min-w-0 gap-4 rounded-2xl border border-[#E5DDD0] bg-white p-5 sm:p-6 shadow-[0_16px_38px_-18px_rgba(28,25,23,0.08)]">
        <div className="relative">
          <Search
            size={16}
            aria-hidden
            className="pointer-events-none absolute inset-y-0 start-3.5 my-auto text-[#78716C]"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={c.searchPlaceholder}
            aria-label={c.searchLabel}
            className="ps-10"
          />
        </div>

        {customers.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#78716C]">{c.empty}</p>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#78716C]">{c.noMatches}</p>
        ) : (
          <div className="grid gap-2.5 max-h-[540px] overflow-y-auto pe-1">
            {filtered.map((customer) => {
              const isSelected = customer.id === selectedId;
              return (
                <div
                  key={customer.id}
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-colors",
                    isSelected
                      ? "border-[#B85A2D] bg-[#FAF5EF]"
                      : "border-[#EDE8E0] bg-[#FAF8F5] hover:border-[#D5C9B8]"
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[#1C1917]">
                        {customer.name}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-medium",
                          customer.status === "ACTIVE"
                            ? "bg-[#E7ECE5] text-[#2F463B]"
                            : "bg-red-50 text-red-700"
                        )}
                      >
                        {customer.status === "ACTIVE"
                          ? c.statusActive
                          : c.statusDisabled}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-[#57534E]" dir="ltr">
                      {customer.phone}
                      {customer.email ? ` · ${customer.email}` : ""}
                    </p>
                    <p className="mt-1 text-[11px] text-[#8C7A6B]">
                      {customer.ordersCount} {c.ordersCountLabel} ·{" "}
                      {customer.createdAtLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedId(customer.id)}
                    className={cn(
                      "min-h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors",
                      isSelected
                        ? "bg-[#B85A2D] text-white"
                        : "border border-[#DED7CB] bg-white text-[#1C1917] hover:border-[#B85A2D] hover:text-[#B85A2D]"
                    )}
                  >
                    {isSelected ? c.selectedBadge : c.chooseButton}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
