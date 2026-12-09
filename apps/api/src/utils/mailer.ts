import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";

const transporter =
  env.SMTP_HOST && env.SMTP_USER
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      })
    : null;

export async function sendMail(options: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  if (env.RESEND_API_KEY && !env.RESEND_API_KEY.includes("replace-with")) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [options.to],
        subject: options.subject,
        text: options.text,
        html: options.html,
      }),
    });
    if (!res.ok) {
      logger.warn({ status: res.status }, "Resend email delivery failed");
    }
    return;
  }

  if (!transporter) {
    logger.info(
      { to: options.to, subject: options.subject, preview: options.text },
      "Email transport not configured; verification/reset link logged"
    );
    return;
  }

  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  });
}
