import nodemailer from "nodemailer";
import { AppError } from "@/lib/errors";
import type { Locale } from "@/lib/i18n";

export const DEFAULT_SMTP_HOST = "smtp.gmail.com";
export const DEFAULT_SMTP_PORT = 465;
export const DEFAULT_SMTP_EMAIL = "wahajjcandless@gmail.com";

function getSmtpHost() {
  return (process.env.SMTP_HOST || DEFAULT_SMTP_HOST).trim();
}

function getSmtpPort() {
  const raw = Number(process.env.SMTP_PORT || DEFAULT_SMTP_PORT);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_SMTP_PORT;
}

export function getSmtpUser() {
  return (process.env.SMTP_USER || DEFAULT_SMTP_EMAIL).trim();
}

function getSmtpPass() {
  return (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || "").trim();
}

export function getEmailFrom() {
  const explicit = process.env.EMAIL_FROM?.trim();
  if (explicit) return explicit;
  return `Wahaj <${getSmtpUser()}>`;
}

export function isSmtpConfigured() {
  return Boolean(getSmtpUser() && getSmtpPass());
}

export function isResendSandboxSender(from: string | undefined) {
  const normalized = (from ?? "").trim().toLowerCase();
  return normalized.includes("@resend.dev");
}

function isResendConfigured() {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() &&
      process.env.EMAIL_FROM?.trim() &&
      !isResendSandboxSender(process.env.EMAIL_FROM)
  );
}

export function isPasswordResetEmailConfigured() {
  return isSmtpConfigured() || isResendConfigured();
}

export function isLocalDevResetAllowed() {
  return process.env.NODE_ENV === "development" && !process.env.VERCEL;
}

export function canDispatchPasswordReset() {
  return isPasswordResetEmailConfigured() || isLocalDevResetAllowed();
}

export function isPublicResetEmailReady() {
  return canDispatchPasswordReset();
}

async function deliverMail(message: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<boolean> {
  if (isSmtpConfigured()) {
    const host = getSmtpHost();
    const port = getSmtpPort();
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user: getSmtpUser(),
        pass: getSmtpPass()
      },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000
    });

    await transporter.sendMail({
      from: getEmailFrom(),
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html
    });
    return true;
  }

  if (isResendConfigured()) {
    const apiKey = process.env.RESEND_API_KEY!.trim();
    const from = process.env.EMAIL_FROM!.trim();
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        html: message.html
      }),
      signal: AbortSignal.timeout(8000)
    });

    if (!res.ok) {
      throw new AppError("Could not send email.");
    }
    return true;
  }

  return false;
}

export async function sendPasswordResetEmail(input: {
  to: string;
  resetUrl: string;
  locale: Locale;
}) {
  const isArabic = input.locale === "ar";
  const subject = isArabic
    ? "إعادة تعيين كلمة المرور — وهج"
    : "Reset your password — Wahaj";
  const heading = isArabic ? "إعادة تعيين كلمة المرور" : "Reset your password";
  const bodyText = isArabic
    ? "تم طلب إعادة تعيين كلمة المرور لحسابك في وهج. هذا الرابط صالح لمدة ١٥ دقيقة لمرة واحدة فقط."
    : "We received a request to reset your Wahaj account password. This link expires in 15 minutes and can only be used once.";
  const ctaText = isArabic ? "تعيين كلمة مرور جديدة" : "Set new password";
  const fallbackLinkLabel = isArabic
    ? "أو انسخ الرابط التالي وافتحه في المتصفح:"
    : "Or copy and open this link in your browser:";
  const ignoreText = isArabic
    ? "إذا لم تطلب ذلك، يمكنك تجاهل هذه الرسالة بأمان."
    : "If you did not request this, you can safely ignore this email.";

  const text = `${heading}\n\n${bodyText}\n\n${input.resetUrl}\n\n${ignoreText}`;
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;background:#F7F4EE;padding:32px;color:#1C1917;" dir="${isArabic ? "rtl" : "ltr"}">
      <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid #E5DDD0;border-radius:20px;padding:32px;">
        <h1 style="margin:0 0 12px;font-size:24px;color:#1C1917;">${heading}</h1>
        <p style="margin:0 0 24px;font-size:14px;line-height:1.7;color:#57534E;">${bodyText}</p>
        <a href="${input.resetUrl}" style="display:inline-block;background:#B85A2D;color:#FFFFFF;text-decoration:none;padding:12px 24px;border-radius:999px;font-size:14px;font-weight:600;">${ctaText}</a>
        <p style="margin:20px 0 6px;font-size:12px;line-height:1.6;color:#78716C;">${fallbackLinkLabel}</p>
        <p style="margin:0 0 16px;font-size:12px;line-height:1.6;word-break:break-all;color:#B85A2D;" dir="ltr">${input.resetUrl}</p>
        <p style="margin:0;font-size:12px;line-height:1.6;color:#78716C;">${ignoreText}</p>
      </div>
    </div>
  `;

  try {
    const sent = await deliverMail({
      to: input.to,
      subject,
      text,
      html
    });
    if (sent) return;
  } catch (error) {
    console.error("[Wahaj Mail] Failed to send password reset email:", error);
    throw new AppError("Could not send password reset email.");
  }

  if (isLocalDevResetAllowed()) {
    console.info(`[Wahaj Dev] Password reset link for ${input.to}: ${input.resetUrl}`);
    return;
  }

  throw new AppError("Password reset email delivery is not configured.");
}

export async function sendNewsletterWelcomeEmail(input: {
  to: string;
  locale: Locale;
}) {
  const isArabic = input.locale === "ar";
  const subject = isArabic
    ? "مرحباً بك في قائمة وهج"
    : "Welcome to Wahaj";
  const heading = isArabic ? "مرحباً بك في وهج" : "Welcome to Wahaj";
  const bodyText = isArabic
    ? "شكراً لانضمامك إلى قائمتنا البريدية. ستصلك أحدث العطور الحصرية ومواعيد التوفر وعروض وهج فور إطلاقها."
    : "Thank you for joining the Wahaj list. You'll be the first to hear about new botanical scents, restocks, and seasonal releases.";

  const sent = await deliverMail({
    to: input.to,
    subject,
    text: `${heading}\n\n${bodyText}`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;background:#F7F4EE;padding:32px;color:#1C1917;" dir="${isArabic ? "rtl" : "ltr"}">
        <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid #E5DDD0;border-radius:20px;padding:32px;">
          <h1 style="margin:0 0 12px;font-size:24px;color:#1C1917;">${heading}</h1>
          <p style="margin:0;font-size:14px;line-height:1.7;color:#57534E;">${bodyText}</p>
        </div>
      </div>
    `
  });

  if (!sent && isLocalDevResetAllowed()) {
    console.info(`[Wahaj Dev] Newsletter subscription saved for ${input.to}`);
  }

  return sent;
}
