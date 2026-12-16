import { env } from '../config/env.js';
import { dispatchEmail } from './mailer.js';
import { dbRun } from '../config/database.js';

/**
 * Strips non-digit characters cleanly for WhatsApp/SMS links.
 */
function sanitizePhoneDigits(phone) {
  return String(phone || '').replace(/[^\d]/g, '');
}

/**
 * Sends a notification through Telegram Bot API if configured, otherwise queues audit log + deep link.
 */
export async function dispatchTelegramNotification({ chatId, handle, text }) {
  const cleanHandle = String(handle || env.concernTelegramHandle || 'ngntc_support').replace(/^@/, '');
  const shareUrl = `https://t.me/${cleanHandle}?text=${encodeURIComponent(text)}`;
  let status = 'Queued (Set TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID for bot push; t.me link ready)';
  let delivered = false;

  if (env.telegramBotToken && (chatId || env.telegramChatId)) {
    try {
      const resp = await fetch(`https://api.telegram.org/bot${env.telegramBotToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId || env.telegramChatId,
          text,
        }),
      });
      if (resp.ok) {
        status = 'Delivered via Telegram Bot API';
        delivered = true;
      } else {
        status = `Telegram API HTTP ${resp.status}`;
      }
    } catch (err) {
      status = `Telegram Dispatch Error: ${err.message}`;
    }
  }

  await dbRun(
    `INSERT INTO email_logs (id, recipient, recipient_name, type, subject, body, time_label, status, provider)
     VALUES (?, ?, ?, 'telegram', ?, ?, ?, ?, 'Telegram Bot / Link')`,
    [
      `TG-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      `@${cleanHandle}`,
      env.concernPersonName,
      text.slice(0, 90),
      text,
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status,
    ]
  );

  return { channel: 'telegram', delivered, status, shareUrl, target: `@${cleanHandle}` };
}

/**
 * Sends a notification through WhatsApp webhook/API if configured, otherwise queues audit log + wa.me link.
 */
export async function dispatchWhatsappNotification({ phone, recipientName, text }) {
  const digits = sanitizePhoneDigits(phone || env.concernWhatsappNumber);
  const shareUrl = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  let status = 'Queued (Set WHATSAPP_API_URL for API relay; wa.me link ready)';
  let delivered = false;

  if (env.whatsappApiUrl) {
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (env.whatsappAccessToken) {
        headers.Authorization = `Bearer ${env.whatsappAccessToken}`;
      }
      const resp = await fetch(env.whatsappApiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ to: phone || env.concernWhatsappNumber, message: text }),
      });
      if (resp.ok) {
        status = 'Delivered via WhatsApp API';
        delivered = true;
      } else {
        status = `WhatsApp API HTTP ${resp.status}`;
      }
    } catch (err) {
      status = `WhatsApp Dispatch Error: ${err.message}`;
    }
  }

  await dbRun(
    `INSERT INTO email_logs (id, recipient, recipient_name, type, subject, body, time_label, status, provider)
     VALUES (?, ?, ?, 'whatsapp', ?, ?, ?, ?, 'WhatsApp Cloud / wa.me')`,
    [
      `WA-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      phone || env.concernWhatsappNumber,
      recipientName || env.concernPersonName,
      text.slice(0, 90),
      text,
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status,
    ]
  );

  return { channel: 'whatsapp', delivered, status, shareUrl, target: phone || env.concernWhatsappNumber };
}

/**
 * Sends an SMS notification via configured gateway webhook or builds compliant sms: deep-link.
 */
export async function dispatchSmsNotification({ phone, recipientName, text }) {
  const cleanPhone = String(phone || env.concernWhatsappNumber || '').trim();
  const smsUrl = `sms:${cleanPhone}?body=${encodeURIComponent(text)}`;
  let status = 'Queued (Set SMS_WEBHOOK_URL for carrier push; sms: link ready)';
  let delivered = false;

  if (env.smsWebhookUrl && cleanPhone) {
    try {
      const resp = await fetch(env.smsWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: cleanPhone, message: text }),
      });
      if (resp.ok) {
        status = 'Delivered via SMS Gateway';
        delivered = true;
      } else {
        status = `SMS Gateway HTTP ${resp.status}`;
      }
    } catch (err) {
      status = `SMS Dispatch Error: ${err.message}`;
    }
  }

  await dbRun(
    `INSERT INTO email_logs (id, recipient, recipient_name, type, subject, body, time_label, status, provider)
     VALUES (?, ?, ?, 'sms', ?, ?, ?, ?, 'SMS Carrier / Link')`,
    [
      `SMS-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      cleanPhone || 'Broadcast SMS',
      recipientName || 'Student / Concern Contact',
      text.slice(0, 90),
      text,
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status,
    ]
  );

  return { channel: 'sms', delivered, status, shareUrl: smsUrl, target: cleanPhone };
}

/**
 * Escalates an unanswered course query to the concern person via Email, Telegram, and WhatsApp.
 */
export async function escalateQueryMultiChannel({
  queryId,
  question,
  studentName,
  studentEmail,
  concernPerson = env.concernPersonName,
  concernRole = 'Course Counselor & Lead Faculty',
  concernEmail = env.concernEmail,
  concernTelegram = env.concernTelegramHandle,
  concernWhatsapp = env.concernWhatsappNumber,
}) {
  const summaryText = [
    `[NGNTC ULTRA AI Escalation #${queryId}]`,
    `From: ${studentName}${studentEmail ? ` (${studentEmail})` : ''}`,
    `Concern Person: ${concernPerson} (${concernRole})`,
    `Query: ${question}`,
    `Action Required: Please follow up directly with the learner.`,
  ].join('\n');

  const [emailRes, telegramRes, whatsappRes] = await Promise.all([
    dispatchEmail({
      recipient: concernEmail,
      recipientName: concernPerson,
      type: 'escalation',
      subject: `Escalated Course Query [${queryId}] from ${studentName}`,
      body: summaryText,
    }),
    dispatchTelegramNotification({
      handle: concernTelegram,
      text: summaryText,
    }),
    dispatchWhatsappNotification({
      phone: concernWhatsapp,
      recipientName: concernPerson,
      text: summaryText,
    }),
  ]);

  return {
    concernPerson,
    concernRole,
    concernEmail,
    concernTelegram: `@${String(concernTelegram).replace(/^@/, '')}`,
    concernWhatsapp,
    channels: {
      email: emailRes,
      telegram: telegramRes,
      whatsapp: whatsappRes,
    },
  };
}
