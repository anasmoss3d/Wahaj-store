import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";

const { sendMailMock, createTransportMock } = vi.hoisted(() => {
  const sendMail = vi.fn();
  const createTransport = vi.fn(() => ({ sendMail }));
  return { sendMailMock: sendMail, createTransportMock: createTransport };
});

vi.mock("nodemailer", () => ({
  default: {
    createTransport: createTransportMock
  }
}));

import {
  DEFAULT_SMTP_EMAIL,
  getEmailFrom,
  getSmtpUser,
  isPublicResetEmailReady,
  isSmtpConfigured,
  sendNewsletterWelcomeEmail,
  sendPasswordResetEmail
} from "@/lib/mail";

describe("mail (nodemailer)", () => {
  const savedEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...savedEnv };
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_PORT;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.GMAIL_APP_PASSWORD;
    delete process.env.EMAIL_FROM;
    delete process.env.RESEND_API_KEY;
  });

  afterEach(() => {
    process.env = { ...savedEnv };
  });

  it("defaults sender email to wahajjcandless@gmail.com", () => {
    expect(DEFAULT_SMTP_EMAIL).toBe("wahajjcandless@gmail.com");
    expect(getSmtpUser()).toBe("wahajjcandless@gmail.com");
    expect(getEmailFrom()).toBe("Wahaj <wahajjcandless@gmail.com>");
  });

  it("reports SMTP configured when an app password is set", () => {
    expect(isSmtpConfigured()).toBe(false);
    process.env.SMTP_PASS = "abcd-efgh-ijkl-mnop";
    expect(isSmtpConfigured()).toBe(true);
    expect(isPublicResetEmailReady()).toBe(true);
  });

  it("sends password reset email via nodemailer using wahajjcandless@gmail.com", async () => {
    process.env.SMTP_PASS = "test-app-password";
    sendMailMock.mockResolvedValueOnce({ messageId: "msg-1" });

    await sendPasswordResetEmail({
      to: "customer@example.com",
      resetUrl: "https://wahaj.example/auth/reset-password?token=abc123",
      locale: "ar"
    });

    expect(createTransportMock).toHaveBeenCalledWith(
      expect.objectContaining({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: {
          user: "wahajjcandless@gmail.com",
          pass: "test-app-password"
        }
      })
    );
    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "Wahaj <wahajjcandless@gmail.com>",
        to: "customer@example.com",
        subject: "إعادة تعيين كلمة المرور — وهج",
        text: expect.stringContaining("https://wahaj.example/auth/reset-password?token=abc123"),
        html: expect.stringContaining("https://wahaj.example/auth/reset-password?token=abc123")
      })
    );
  });

  it("throws AppError when nodemailer fails to send password reset email", async () => {
    process.env.SMTP_PASS = "test-app-password";
    sendMailMock.mockRejectedValueOnce(new Error("SMTP auth failed"));
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      sendPasswordResetEmail({
        to: "customer@example.com",
        resetUrl: "https://wahaj.example/auth/reset-password?token=abc123",
        locale: "en"
      })
    ).rejects.toBeInstanceOf(AppError);

    errorSpy.mockRestore();
  });

  it("sends newsletter welcome email via nodemailer when configured", async () => {
    process.env.SMTP_PASS = "test-app-password";
    sendMailMock.mockResolvedValueOnce({ messageId: "msg-2" });

    const sent = await sendNewsletterWelcomeEmail({
      to: "subscriber@example.com",
      locale: "en"
    });

    expect(sent).toBe(true);
    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "Wahaj <wahajjcandless@gmail.com>",
        to: "subscriber@example.com",
        subject: "Welcome to Wahaj"
      })
    );
  });
});
