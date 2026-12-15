import cron from 'node-cron';
import { dbAll, dbRun } from '../config/database.js';
import { dispatchEmail } from './mailer.js';
import { env } from '../config/env.js';

let scheduledTask = null;

export async function runPaymentDueSweep() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const thresholdDate = new Date();
  thresholdDate.setDate(thresholdDate.getDate() + 3);
  const thresholdStr = thresholdDate.toISOString().slice(0, 10);

  // Mark past-due pending invoices as Overdue
  await dbRun(
    `UPDATE payments SET status = 'Overdue' WHERE status = 'Pending' AND due_date < ?`,
    [todayStr]
  );

  // Find all unpaid invoices due within 3 days or already overdue
  const dueInvoices = await dbAll(
    `SELECT * FROM payments WHERE status IN ('Pending', 'Overdue') AND due_date <= ?`,
    [thresholdStr]
  );

  const dispatched = [];
  for (const pmt of dueInvoices) {
    await dbRun(
      `UPDATE payments SET reminders_sent = reminders_sent + 1 WHERE invoice_id = ?`,
      [pmt.invoice_id]
    );

    const log = await dispatchEmail({
      recipient: pmt.student_email,
      recipientName: pmt.student_name,
      type: 'payment-reminder',
      subject: `Payment ${pmt.status === 'Overdue' ? 'Overdue' : 'Due'} Reminder: ${pmt.course_code} (${pmt.amount})`,
      body: `Dear ${pmt.student_name},\n\nYour tuition invoice ${pmt.invoice_id} for ${pmt.course_code} (${pmt.amount}) has due date ${pmt.due_date}. Please complete settlement via your NGNTC student portal.\n\nRegards,\nNGNTC Finance & Operations`,
    });

    const notifId = `notif-due-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    await dbRun(
      `INSERT INTO notifications (id, user_id, title, body, time_label, type, unread)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        notifId,
        pmt.student_id,
        `Tuition Payment ${pmt.status}`,
        `Invoice ${pmt.invoice_id} (${pmt.amount}) for ${pmt.course_code} is due on ${pmt.due_date}.`,
        'Just now',
        'payment',
        true,
      ]
    );

    dispatched.push({ invoiceId: pmt.invoice_id, email: pmt.student_email, logId: log.id });
  }

  return {
    checkedAt: new Date().toISOString(),
    remindersDispatched: dispatched.length,
    details: dispatched,
  };
}

export function startScheduler() {
  if (!env.enableCron || scheduledTask) return;
  // Run daily at 09:00 AM server time
  scheduledTask = cron.schedule('0 9 * * *', async () => {
    try {
      await runPaymentDueSweep();
    } catch (err) {
      console.error('Automated payment sweep failed:', err.message);
    }
  });
}

export function stopScheduler() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
}
