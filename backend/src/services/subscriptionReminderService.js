const { PrismaClient } = require("@prisma/client");
const { sendEmail } = require("../email/emailSender");

const prisma = new PrismaClient();

const DAY_MS = 1000 * 60 * 60 * 24;
const REMINDER_INTERVAL_DAYS = Number(process.env.SUBSCRIPTION_REMINDER_DAYS || 15);
const CHECK_INTERVAL_MS = Number(
  process.env.SUBSCRIPTION_REMINDER_CHECK_MS || 60 * 60 * 1000
); // hourly
const CLIENT_URL = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");

let schedulerTimer = null;

function formatDate(date) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Finds active subscriptions due for a 15-day renewal reminder and expired
 * subscriptions transitioning to EXPIRED, then sends reminder emails and
 * updates tracking timestamps so restarts never duplicate emails.
 */
async function processSubscriptionReminders(now = new Date()) {
  const intervalMs = REMINDER_INTERVAL_DAYS * DAY_MS;

  // 1. Mark newly expired active subscriptions and notify once
  const expiredSubs = await prisma.usersubscription.findMany({
    where: {
      status: "ACTIVE",
      endDate: { lt: now },
    },
    include: {
      user: { select: { id: true, name: true, email: true, emailVerified: true } },
      subscriptionplan: true,
    },
  });

  // Group expired by userId so a user with stacked past rows only gets one expiry notice
  const expiredByUser = new Map();
  for (const sub of expiredSubs) {
    if (!expiredByUser.has(sub.userId)) expiredByUser.set(sub.userId, []);
    expiredByUser.get(sub.userId).push(sub);
  }

  let expiredNotified = 0;
  for (const [userId, subs] of expiredByUser.entries()) {
    // Check if user still has another active future subscription
    const stillActive = await prisma.usersubscription.findFirst({
      where: { userId, status: "ACTIVE", endDate: { gte: now } },
    });

    await prisma.usersubscription.updateMany({
      where: { id: { in: subs.map((s) => s.id) } },
      data: { status: "EXPIRED" },
    });

    if (stillActive) continue;

    const latestExpired = subs.sort(
      (a, b) => new Date(b.endDate) - new Date(a.endDate)
    )[0];
    const user = latestExpired.user;
    if (!user?.email) continue;

    const planName =
      latestExpired.subscriptionplan?.name ||
      `${latestExpired.subscriptionplan?.duration || ""} Month(s) Plan`.trim();

    const result = await sendEmail(
      user.email,
      "Your FolioMax subscription has expired — Renew now",
      "subscriptionRenewal.html",
      {
        name: user.name || "Investor",
        statusMessage:
          "Your FolioMax subscription has expired. Renew today to restore uninterrupted access to all premium reports, spreadsheets, and courses.",
        planName,
        daysLeftLabel: "Expired (0 days left)",
        expiryDate: formatDate(latestExpired.endDate),
        renewLink: `${CLIENT_URL}/subscription?renew=true`,
        portalLink: `${CLIENT_URL}/customer`,
        privacyLink: `${CLIENT_URL}/privacy-policy`,
        year: String(now.getFullYear()),
      }
    );

    if (result.success) {
      expiredNotified += 1;
      await prisma.usersubscription.update({
        where: { id: latestExpired.id },
        data: { lastReminderSentAt: now },
      });
    }
  }

  // 2. Send 15-day periodic renewal reminders to active subscribers
  const activeSubs = await prisma.usersubscription.findMany({
    where: {
      status: "ACTIVE",
      endDate: { gte: now },
    },
    include: {
      user: { select: { id: true, name: true, email: true } },
      subscriptionplan: true,
    },
    orderBy: { endDate: "asc" },
  });

  const activeByUser = new Map();
  for (const sub of activeSubs) {
    if (!activeByUser.has(sub.userId)) activeByUser.set(sub.userId, []);
    activeByUser.get(sub.userId).push(sub);
  }

  let remindersSent = 0;
  for (const [, subs] of activeByUser.entries()) {
    const earliestStart = subs[0].startDate;
    const latestSub = subs[subs.length - 1];
    const user = latestSub.user;
    if (!user?.email) continue;

    // Most recent reminder sent across this user's active subscription rows
    const lastSentDates = subs
      .map((s) => s.lastReminderSentAt)
      .filter(Boolean)
      .map((d) => new Date(d).getTime());

    const lastAnchorMs =
      lastSentDates.length > 0
        ? Math.max(...lastSentDates)
        : new Date(earliestStart).getTime();

    if (now.getTime() - lastAnchorMs < intervalMs) {
      continue;
    }

    const daysLeft = Math.max(
      0,
      Math.ceil((new Date(latestSub.endDate).getTime() - now.getTime()) / DAY_MS)
    );
    const planName =
      latestSub.subscriptionplan?.name ||
      `${latestSub.subscriptionplan?.duration || ""} Month(s) Plan`.trim();

    const result = await sendEmail(
      user.email,
      `FolioMax Subscription Reminder: ${daysLeft} day${daysLeft === 1 ? "" : "s"} left`,
      "subscriptionRenewal.html",
      {
        name: user.name || "Investor",
        statusMessage: `This is your regular subscription update. You currently have ${daysLeft} day${daysLeft === 1 ? "" : "s"} remaining on your active plan.`,
        planName,
        daysLeftLabel: `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`,
        expiryDate: formatDate(latestSub.endDate),
        renewLink: `${CLIENT_URL}/subscription?renew=true`,
        portalLink: `${CLIENT_URL}/customer`,
        privacyLink: `${CLIENT_URL}/privacy-policy`,
        year: String(now.getFullYear()),
      }
    );

    if (result.success) {
      remindersSent += 1;
      await prisma.usersubscription.updateMany({
        where: { id: { in: subs.map((s) => s.id) } },
        data: { lastReminderSentAt: now },
      });
    }
  }

  return { remindersSent, expiredNotified };
}

function startSubscriptionReminderJob() {
  if (schedulerTimer) return;

  // Initial pass shortly after startup
  const initialDelay = setTimeout(() => {
    processSubscriptionReminders().catch((err) =>
      console.error("Subscription reminder job error:", err)
    );
  }, 10 * 1000);
  if (initialDelay.unref) initialDelay.unref();

  schedulerTimer = setInterval(() => {
    processSubscriptionReminders().catch((err) =>
      console.error("Subscription reminder job error:", err)
    );
  }, CHECK_INTERVAL_MS);
  if (schedulerTimer.unref) schedulerTimer.unref();

  console.log(
    `🔔 Subscription renewal reminder job scheduled (every ${REMINDER_INTERVAL_DAYS} days, check interval ${Math.round(
      CHECK_INTERVAL_MS / 60000
    )}m)`
  );
}

module.exports = {
  processSubscriptionReminders,
  startSubscriptionReminderJob,
  REMINDER_INTERVAL_DAYS,
};
