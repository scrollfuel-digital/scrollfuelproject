import nodemailer from "nodemailer";

const createTransporter = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

export const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = createTransporter();
  if (!transporter) {
    console.warn(`[Mailer] Email credentials not configured. Skipping send to ${to} (${subject}).`);
    return { sent: false, skipped: true };
  }

  try {
    await transporter.sendMail({
      from: `"ScrollFuel" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
      text,
    });
    return { sent: true };
  } catch (error) {
    console.error("[Mailer] Failed to send email:", error.message);
    return { sent: false, error: error.message };
  }
};

export const sendVerificationEmail = async ({ to, name, verifyUrl }) =>
  sendEmail({
    to,
    subject: "Verify your ScrollFuel email address",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:28px;border:1px solid #e5e7eb;border-radius:12px;background:#ffffff;color:#111827">
        <h2 style="color:#8bc53f;margin-top:0">Welcome to ScrollFuel, ${name}!</h2>
        <p>Please verify your email address to complete your account setup.</p>
        <p style="margin:24px 0">
          <a href="${verifyUrl}" style="background:#8bc53f;color:#000000;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">
            Verify Email Address
          </a>
        </p>
        <p style="font-size:13px;color:#6b7280">This link expires in 24 hours. If you did not create a ScrollFuel account, you can safely ignore this email.</p>
      </div>
    `,
    text: `Welcome to ScrollFuel, ${name}! Verify your email here: ${verifyUrl}`,
  });

export const sendPasswordResetEmail = async ({ to, name, resetUrl }) =>
  sendEmail({
    to,
    subject: "Reset your ScrollFuel password",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:28px;border:1px solid #e5e7eb;border-radius:12px;background:#ffffff;color:#111827">
        <h2 style="color:#8bc53f;margin-top:0">Password Reset Request</h2>
        <p>Hi ${name || "there"}, we received a request to reset your ScrollFuel password.</p>
        <p style="margin:24px 0">
          <a href="${resetUrl}" style="background:#8bc53f;color:#000000;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">
            Reset Password
          </a>
        </p>
        <p style="font-size:13px;color:#6b7280">This link expires in 15 minutes. If you did not request a password reset, please ignore this email.</p>
      </div>
    `,
    text: `Reset your ScrollFuel password using this link (expires in 15 minutes): ${resetUrl}`,
  });
