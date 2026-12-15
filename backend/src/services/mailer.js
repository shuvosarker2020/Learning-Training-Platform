import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { dbRun } from '../config/database.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (env.smtpHost && env.smtpUser) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
  }
  return transporter;
}

export async function dispatchEmail({
  recipient,
  recipientName = 'NGNTC User',
  type = 'system',
  subject,
  body = '',
  html = '',
}) {
  const smtp = getTransporter();
  let status = 'Logged (Set SMTP_HOST in .env for live relay)';
  let provider = 'Local Audit Queue';

  if (smtp) {
    try {
      await smtp.sendMail({
        from: env.smtpFrom,
        to: recipient,
        subject,
        text: body || subject,
        html: html || `<p>${(body || subject).replace(/\n/g, '<br/>')}</p>`,
      });
      status = 'Delivered (250 OK)';
      provider = `SMTP (${env.smtpHost})`;
    } catch (err) {
      status = `SMTP Error: ${err.message}`;
      provider = `SMTP (${env.smtpHost})`;
    }
  }

  const id = `EML-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  await dbRun(
    `INSERT INTO email_logs (id, recipient, recipient_name, type, subject, body, time_label, status, provider)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, recipient, recipientName, type, subject, body, timeLabel, status, provider]
  );

  return {
    id,
    recipient,
    recipientName,
    type,
    subject,
    time: timeLabel,
    status,
    provider,
  };
}
