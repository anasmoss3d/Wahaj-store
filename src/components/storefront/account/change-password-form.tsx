"use client";

import { useActionState, useEffect, useRef } from "react";
import { KeyRound } from "lucide-react";
import { changeCustomerPasswordAction } from "@/app/actions/auth";
import { PasswordInput } from "@/components/storefront/auth/password-input";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { FormMessage, SubmitButton } from "@/components/ui/form-message";
import type { Dictionary } from "@/lib/i18n";

export function ChangePasswordForm({ labels }: { labels: Dictionary }) {
  const [state, action] = useActionState(changeCustomerPasswordAction, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state.success]);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[#EDE8E0] bg-[#FAF8F5] text-[#B85A2D]">
          <KeyRound size={16} aria-hidden />
        </span>
        <div>
          <h2 className="font-editorial text-2xl font-black text-[#1C1917]">
            {labels.changePasswordTitle}
          </h2>
          <p className="text-xs font-light text-[#665E57]">
            {labels.changePasswordSubtitle}
          </p>
        </div>
      </div>

      <FormMessage error={state.error} success={state.success} />

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="account-current-password">{labels.currentPassword}</FieldLabel>
          <PasswordInput
            id="account-current-password"
            name="currentPassword"
            autoComplete="current-password"
            showLabel={labels.showPassword}
            hideLabel={labels.hidePassword}
            required
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="account-new-password">{labels.newPassword}</FieldLabel>
            <PasswordInput
              id="account-new-password"
              name="newPassword"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              showLabel={labels.showPassword}
              hideLabel={labels.hidePassword}
              required
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="account-confirm-password">
              {labels.confirmNewPassword}
            </FieldLabel>
            <PasswordInput
              id="account-confirm-password"
              name="confirmPassword"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              showLabel={labels.showPassword}
              hideLabel={labels.hidePassword}
              required
            />
          </Field>
        </div>
        <FieldDescription className="-mt-2">{labels.passwordHint}</FieldDescription>

        <Field>
          <SubmitButton className="w-full sm:w-auto" pendingLabel={labels.saving}>
            {labels.updatePassword}
          </SubmitButton>
        </Field>
      </FieldGroup>
    </form>
  );
}
