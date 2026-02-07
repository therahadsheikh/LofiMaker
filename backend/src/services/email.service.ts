import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const generateVerificationCode = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export const sendVerificationEmail = async (to: string, code: string): Promise<void> => {
  const html = `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #f8f7ff; border-radius: 16px;">
      <div style="text-align: center; margin-bottom: 24px;">
        <h1 style="color: #7c3aed; margin: 0; font-size: 28px;">LofiMaker</h1>
        <p style="color: #64748b; margin: 4px 0 0;">Verify your email address</p>
      </div>
      <div style="background: white; border-radius: 12px; padding: 32px; text-align: center; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
        <p style="color: #334155; font-size: 15px; margin: 0 0 20px;">Enter this code to complete your registration:</p>
        <div style="font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #7c3aed; background: #f5f3ff; padding: 16px 24px; border-radius: 8px; display: inline-block;">
          ${code}
        </div>
        <p style="color: #94a3b8; font-size: 13px; margin: 20px 0 0;">This code expires in 10 minutes.</p>
      </div>
      <p style="color: #94a3b8; font-size: 12px; text-align: center; margin: 16px 0 0;">If you didn't request this, you can safely ignore this email.</p>
    </div>
  `;

  await transporter.sendMail({
    from: process.env.SMTP_FROM || '"LofiMaker" <noreply@lofimaker.com>',
    to,
    subject: 'LofiMaker - Verify Your Email',
    html,
  });
};
