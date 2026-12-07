const crypto = require("crypto");
const path = require("path");
const dotenv = require("dotenv");
const QRCode = require("qrcode");
const { PrismaClient, $Enums } = require("@prisma/client");

const prisma = new PrismaClient();

const DAY_MS = 1000 * 60 * 60 * 24;
const UPI_ID_KEY = "payment_upi_id";
const UPI_NAME_KEY = "payment_upi_name";
const UPI_ID_REGEX = /^[A-Za-z0-9._-]{2,}@[A-Za-z0-9]{2,}$/;
const UTR_REGEX = /^[A-Za-z0-9_-]{6,40}$/;

/* ======================================================
   HELPERS: UPI CONFIG & LINK/QR GENERATION
====================================================== */
async function getUpiConfig() {
  const rows = await prisma.sitecontent.findMany({
    where: { key: { in: [UPI_ID_KEY, UPI_NAME_KEY] } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));

  if (!map.get(UPI_ID_KEY) || !map.get(UPI_NAME_KEY)) {
    dotenv.config({
      path: path.resolve(__dirname, "../../.env"),
      override: true,
    });
  }

  const upiId = (map.get(UPI_ID_KEY) || process.env.UPI_ID || "").trim();
  const payeeName = (
    map.get(UPI_NAME_KEY) ||
    process.env.UPI_PAYEE_NAME ||
    "FolioMax"
  ).trim();

  return { upiId, payeeName };
}

function buildUpiLink({ upiId, payeeName, amountInr, note }) {
  const params = new URLSearchParams({
    pa: upiId,
    pn: payeeName,
    cu: "INR",
  });
  if (amountInr !== undefined && amountInr !== null) {
    const amt = Number(amountInr);
    params.set("am", Number.isInteger(amt) ? String(amt) : amt.toFixed(2));
  }
  if (note) {
    params.set("tn", note);
  }
  return `upi://pay?${params.toString().replace(/\+/g, "%20")}`;
}

async function generateUpiQrDataUrl(upiLink) {
  return QRCode.toDataURL(upiLink, {
    width: 280,
    margin: 2,
    color: { dark: "#0f172a", light: "#ffffff" },
  });
}

/* ======================================================
   1️⃣ INITIATE UPI PAYMENT (GENERATE LINK + QR)
====================================================== */
exports.initiateUpiPayment = async (req, res) => {
  try {
    const { planId } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }

    if (!planId) {
      return res.status(400).json({ ok: false, error: "planId is required" });
    }

    const plan = await prisma.subscriptionplan.findUnique({
      where: { id: Number(planId) },
    });

    if (!plan || !plan.isActive) {
      return res.status(404).json({ ok: false, error: "Invalid subscription plan" });
    }

    const { upiId, payeeName } = await getUpiConfig();
    if (!upiId) {
      return res.status(500).json({
        ok: false,
        error: "UPI ID is not configured. Please contact support.",
      });
    }

    const referenceId = `FMX${Date.now()}${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;

    const upiLink = buildUpiLink({
      upiId,
      payeeName,
      amountInr: plan.price,
      note: `FolioMax ${plan.name}`,
    });

    const standardUpiLink = buildUpiLink({
      upiId,
      payeeName,
    });

    const [qrDataUrl, standardQrDataUrl] = await Promise.all([
      generateUpiQrDataUrl(upiLink),
      generateUpiQrDataUrl(standardUpiLink),
    ]);

    const payment = await prisma.payment.create({
      data: {
        userId,
        planId: plan.id,
        referenceId,
        upiId,
        upiLink,
        amount: plan.price * 100, // store in paisa consistently
        currency: "INR",
        status: $Enums.payment_status.CREATED,
        method: $Enums.payment_method.UPI,
        email: req.user.email || null,
      },
    });

    return res.status(201).json({
      ok: true,
      payment: {
        id: payment.id,
        referenceId: payment.referenceId,
        amountInr: plan.price,
        currency: payment.currency,
        upiId,
        payeeName,
        upiLink,
        qrDataUrl,
        standardUpiLink,
        standardQrDataUrl,
        status: payment.status,
        plan: {
          id: plan.id,
          name: plan.name,
          duration: plan.duration,
          price: plan.price,
        },
      },
    });
  } catch (err) {
    console.error("Initiate UPI Payment Error:", err);
    return res.status(500).json({
      ok: false,
      error: "Failed to initiate UPI payment",
      detail: err.message,
    });
  }
};

/* ======================================================
   2️⃣ SUBMIT UTR / TRANSACTION REFERENCE
====================================================== */
exports.submitUtr = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }

    const { paymentId, utrNumber } = req.body;
    const cleanUtr = String(utrNumber || "").trim();

    if (!paymentId) {
      return res.status(400).json({ ok: false, error: "paymentId is required" });
    }

    if (!UTR_REGEX.test(cleanUtr)) {
      return res.status(400).json({
        ok: false,
        error:
          "Please enter a valid UTR / transaction reference (6-40 alphanumeric characters).",
      });
    }

    const payment = await prisma.payment.findUnique({
      where: { id: Number(paymentId) },
      include: { subscriptionplan: true, usersubscription: true },
    });

    if (!payment || payment.userId !== userId) {
      return res.status(404).json({ ok: false, error: "Payment request not found" });
    }

    if (payment.status === $Enums.payment_status.PENDING_VERIFICATION) {
      return res.status(400).json({
        ok: false,
        error: "UTR already submitted and pending admin verification.",
      });
    }

    if (payment.status === $Enums.payment_status.SUCCESS) {
      return res.status(400).json({
        ok: false,
        error: "This payment is already verified and approved.",
      });
    }

    if (payment.status !== $Enums.payment_status.CREATED) {
      return res.status(400).json({
        ok: false,
        error: `Cannot submit UTR for payment in ${payment.status} state.`,
      });
    }

    if (!payment.planId) {
      return res.status(400).json({
        ok: false,
        error: "Subscription plan missing on this payment request.",
      });
    }

    const duplicateUtr = await prisma.payment.findFirst({
      where: {
        utrNumber: cleanUtr,
        id: { not: payment.id },
      },
    });

    if (duplicateUtr) {
      return res.status(409).json({
        ok: false,
        error: "This UTR / transaction reference has already been used.",
      });
    }

    const now = new Date();

    const updated = await prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          utrNumber: cleanUtr,
          status: $Enums.payment_status.PENDING_VERIFICATION,
          submittedAt: now,
          rejectionReason: null,
        },
        include: { subscriptionplan: true },
      });

      // Record a PENDING subscription entry; activation happens ONLY after admin approval
      if (!payment.usersubscription || payment.usersubscription.length === 0) {
        await tx.usersubscription.create({
          data: {
            userId,
            planId: payment.planId,
            paymentId: payment.id,
            startDate: now,
            endDate: now,
            status: "PENDING",
          },
        });
      }

      return updatedPayment;
    });

    return res.status(200).json({
      ok: true,
      message:
        "Payment reference submitted! Your subscription will activate once verified by an admin.",
      payment: {
        id: updated.id,
        referenceId: updated.referenceId,
        utrNumber: updated.utrNumber,
        amountInr: updated.amount / 100,
        status: updated.status,
        submittedAt: updated.submittedAt,
        planName: updated.subscriptionplan?.name || null,
      },
    });
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(409).json({
        ok: false,
        error: "This UTR / transaction reference has already been used.",
      });
    }
    console.error("Submit UTR Error:", err);
    return res.status(500).json({
      ok: false,
      error: "Failed to submit UTR",
      detail: err.message,
    });
  }
};

/* ======================================================
   3️⃣ GET SUBSCRIPTION STATUS
====================================================== */
exports.getSubscriptionStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const now = new Date();

    const [activeSubs, pendingPayment] = await Promise.all([
      prisma.usersubscription.findMany({
        where: {
          userId,
          status: "ACTIVE",
          endDate: { gte: now },
        },
        include: {
          subscriptionplan: true,
        },
        orderBy: { endDate: "asc" },
      }),
      prisma.payment.findFirst({
        where: {
          userId,
          status: $Enums.payment_status.PENDING_VERIFICATION,
        },
        include: {
          subscriptionplan: true,
        },
        orderBy: { submittedAt: "desc" },
      }),
    ]);

    const pendingPayload = pendingPayment
      ? {
          id: pendingPayment.id,
          referenceId: pendingPayment.referenceId,
          utrNumber: pendingPayment.utrNumber,
          amountInr: pendingPayment.amount / 100,
          planId: pendingPayment.planId,
          planName: pendingPayment.subscriptionplan?.name || null,
          planDuration: pendingPayment.subscriptionplan?.duration || null,
          submittedAt: pendingPayment.submittedAt,
        }
      : null;

    if (activeSubs.length > 0) {
      const latestSub = activeSubs[activeSubs.length - 1];
      const earliestStart = activeSubs[0].startDate;
      const expiry = latestSub.endDate;
      const daysLeft = Math.max(
        0,
        Math.ceil((new Date(expiry).getTime() - now.getTime()) / DAY_MS)
      );
      const totalDays = Math.max(
        1,
        Math.ceil(
          (new Date(expiry).getTime() - new Date(earliestStart).getTime()) /
            DAY_MS
        )
      );

      return res.json({
        ok: true,
        active: true,
        startDate: earliestStart,
        expiry,
        daysLeft,
        totalDays,
        isExpiringSoon: daysLeft <= 15,
        planId: latestSub.planId,
        planName: latestSub.subscriptionplan?.name || null,
        planDuration: latestSub.subscriptionplan?.duration || null,
        planPrice: latestSub.subscriptionplan?.price || null,
        lastExpired: null,
        pendingPayment: pendingPayload,
        latestRejected: null,
      });
    }

    const [lastSub, latestSubmission] = await Promise.all([
      prisma.usersubscription.findFirst({
        where: {
          userId,
          status: { in: ["ACTIVE", "EXPIRED"] },
          endDate: { lt: now },
        },
        include: {
          subscriptionplan: true,
        },
        orderBy: { endDate: "desc" },
      }),
      prisma.payment.findFirst({
        where: {
          userId,
          status: {
            in: [
              $Enums.payment_status.PENDING_VERIFICATION,
              $Enums.payment_status.REJECTED,
              $Enums.payment_status.SUCCESS,
            ],
          },
        },
        include: { subscriptionplan: true },
        orderBy: { updatedAt: "desc" },
      }),
    ]);

    const latestRejected =
      latestSubmission?.status === $Enums.payment_status.REJECTED
        ? {
            id: latestSubmission.id,
            referenceId: latestSubmission.referenceId,
            utrNumber: latestSubmission.utrNumber,
            rejectionReason: latestSubmission.rejectionReason,
            planName: latestSubmission.subscriptionplan?.name || null,
            verifiedAt: latestSubmission.verifiedAt,
          }
        : null;

    return res.json({
      ok: true,
      active: false,
      startDate: null,
      expiry: null,
      daysLeft: 0,
      totalDays: 0,
      isExpiringSoon: false,
      planId: null,
      planName: null,
      planDuration: null,
      planPrice: null,
      lastExpired: lastSub
        ? {
            planId: lastSub.planId,
            planName: lastSub.subscriptionplan?.name || null,
            planDuration: lastSub.subscriptionplan?.duration || null,
            expiry: lastSub.endDate,
          }
        : null,
      pendingPayment: pendingPayload,
      latestRejected,
    });
  } catch (err) {
    console.error("Status Error:", err);
    return res.status(500).json({ ok: false });
  }
};

/* ======================================================
   4️⃣ ADMIN: LIST PAYMENTS & SUMMARY
====================================================== */
exports.adminListPayments = async (req, res) => {
  try {
    const statusParam = String(req.query.status || "ALL").toUpperCase();
    const search = String(req.query.search || "").trim();

    const where = {};
    if (
      statusParam !== "ALL" &&
      Object.values($Enums.payment_status).includes(statusParam)
    ) {
      where.status = statusParam;
    }

    if (search) {
      where.OR = [
        { referenceId: { contains: search } },
        { utrNumber: { contains: search } },
        { user: { email: { contains: search } } },
        { user: { name: { contains: search } } },
      ];
    }

    const [
      payments,
      pendingCount,
      approvedCount,
      rejectedCount,
      revenueAgg,
    ] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          subscriptionplan: {
            select: { id: true, name: true, duration: true, price: true },
          },
        },
        orderBy: [{ submittedAt: "desc" }, { createdAt: "desc" }],
      }),
      prisma.payment.count({
        where: { status: $Enums.payment_status.PENDING_VERIFICATION },
      }),
      prisma.payment.count({
        where: { status: $Enums.payment_status.SUCCESS },
      }),
      prisma.payment.count({
        where: { status: $Enums.payment_status.REJECTED },
      }),
      prisma.payment.aggregate({
        where: { status: $Enums.payment_status.SUCCESS },
        _sum: { amount: true },
      }),
    ]);

    return res.json({
      ok: true,
      summary: {
        pendingCount,
        approvedCount,
        rejectedCount,
        totalRevenueInr: (revenueAgg._sum.amount || 0) / 100,
      },
      payments: payments.map((p) => ({
        id: p.id,
        referenceId: p.referenceId,
        utrNumber: p.utrNumber,
        upiId: p.upiId,
        amountInr: p.amount / 100,
        currency: p.currency,
        status: p.status,
        method: p.method,
        rejectionReason: p.rejectionReason,
        submittedAt: p.submittedAt,
        verifiedAt: p.verifiedAt,
        paidAt: p.paidAt,
        createdAt: p.createdAt,
        user: p.user,
        plan: p.subscriptionplan,
      })),
    });
  } catch (err) {
    console.error("Admin List Payments Error:", err);
    return res.status(500).json({ ok: false, error: "Failed to load payments" });
  }
};

/* ======================================================
   5️⃣ ADMIN: APPROVE PAYMENT & ACTIVATE SUBSCRIPTION
====================================================== */
exports.adminApprovePayment = async (req, res) => {
  try {
    const paymentId = Number(req.params.id);
    const adminId = req.user.id;
    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
        include: {
          subscriptionplan: true,
          usersubscription: true,
        },
      });

      if (!payment) {
        return { errorStatus: 404, error: "Payment request not found" };
      }

      if (payment.status === $Enums.payment_status.SUCCESS) {
        return { errorStatus: 400, error: "Payment is already approved" };
      }

      if (payment.status !== $Enums.payment_status.PENDING_VERIFICATION) {
        return {
          errorStatus: 400,
          error: `Only PENDING_VERIFICATION payments can be approved (current: ${payment.status})`,
        };
      }

      const planId = payment.planId || payment.usersubscription?.[0]?.planId;
      const plan =
        payment.subscriptionplan ||
        (planId
          ? await tx.subscriptionplan.findUnique({ where: { id: planId } })
          : null);

      if (!plan) {
        return { errorStatus: 400, error: "Subscription plan not found for payment" };
      }

      const existingActive = await tx.usersubscription.findFirst({
        where: {
          userId: payment.userId,
          status: "ACTIVE",
          endDate: { gte: now },
        },
        orderBy: { endDate: "desc" },
      });

      const startDate = existingActive ? existingActive.endDate : now;
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + plan.duration);

      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: $Enums.payment_status.SUCCESS,
          paidAt: now,
          verifiedById: adminId,
          verifiedAt: now,
          rejectionReason: null,
        },
      });

      const pendingSub = payment.usersubscription?.find(
        (s) => s.status === "PENDING"
      );

      let activatedSub;
      if (pendingSub) {
        activatedSub = await tx.usersubscription.update({
          where: { id: pendingSub.id },
          data: {
            startDate,
            endDate,
            status: "ACTIVE",
            lastReminderSentAt: null,
          },
        });
      } else {
        activatedSub = await tx.usersubscription.create({
          data: {
            userId: payment.userId,
            planId: plan.id,
            paymentId: payment.id,
            startDate,
            endDate,
            status: "ACTIVE",
            lastReminderSentAt: null,
          },
        });
      }

      return { updatedPayment, activatedSub, plan };
    });

    if (result.error) {
      return res.status(result.errorStatus).json({ ok: false, error: result.error });
    }

    return res.json({
      ok: true,
      message: "Payment approved and subscription activated.",
      payment: result.updatedPayment,
      subscription: result.activatedSub,
    });
  } catch (err) {
    console.error("Admin Approve Payment Error:", err);
    return res.status(500).json({ ok: false, error: "Failed to approve payment" });
  }
};

/* ======================================================
   6️⃣ ADMIN: REJECT PAYMENT
====================================================== */
exports.adminRejectPayment = async (req, res) => {
  try {
    const paymentId = Number(req.params.id);
    const adminId = req.user.id;
    const reason = String(
      req.body?.reason || "Payment could not be verified"
    ).trim();
    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
      });

      if (!payment) {
        return { errorStatus: 404, error: "Payment request not found" };
      }

      if (payment.status !== $Enums.payment_status.PENDING_VERIFICATION) {
        return {
          errorStatus: 400,
          error: `Only PENDING_VERIFICATION payments can be rejected (current: ${payment.status})`,
        };
      }

      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: $Enums.payment_status.REJECTED,
          rejectionReason: reason,
          verifiedById: adminId,
          verifiedAt: now,
        },
      });

      await tx.usersubscription.updateMany({
        where: {
          paymentId: payment.id,
          status: "PENDING",
        },
        data: {
          status: "REJECTED",
        },
      });

      return { updatedPayment };
    });

    if (result.error) {
      return res.status(result.errorStatus).json({ ok: false, error: result.error });
    }

    return res.json({
      ok: true,
      message: "Payment rejected.",
      payment: result.updatedPayment,
    });
  } catch (err) {
    console.error("Admin Reject Payment Error:", err);
    return res.status(500).json({ ok: false, error: "Failed to reject payment" });
  }
};

/* ======================================================
   7️⃣ ADMIN: GET / UPDATE PERSONAL UPI CONFIG
====================================================== */
exports.adminGetUpiConfig = async (req, res) => {
  try {
    const config = await getUpiConfig();
    return res.json({ ok: true, ...config });
  } catch (err) {
    console.error("Get UPI Config Error:", err);
    return res.status(500).json({ ok: false, error: "Failed to load UPI config" });
  }
};

exports.adminUpdateUpiConfig = async (req, res) => {
  try {
    const upiId = String(req.body?.upiId || "").trim();
    const payeeName = String(req.body?.payeeName || "FolioMax").trim();

    if (!UPI_ID_REGEX.test(upiId)) {
      return res.status(400).json({
        ok: false,
        error: "Enter a valid UPI ID (e.g. name@bank).",
      });
    }

    if (!payeeName) {
      return res.status(400).json({
        ok: false,
        error: "Payee name is required.",
      });
    }

    await Promise.all([
      prisma.sitecontent.upsert({
        where: { key: UPI_ID_KEY },
        update: { value: upiId, updatedBy: req.user.id },
        create: {
          key: UPI_ID_KEY,
          value: upiId,
          pageName: "payment",
          updatedBy: req.user.id,
        },
      }),
      prisma.sitecontent.upsert({
        where: { key: UPI_NAME_KEY },
        update: { value: payeeName, updatedBy: req.user.id },
        create: {
          key: UPI_NAME_KEY,
          value: payeeName,
          pageName: "payment",
          updatedBy: req.user.id,
        },
      }),
    ]);

    return res.json({ ok: true, upiId, payeeName });
  } catch (err) {
    console.error("Update UPI Config Error:", err);
    return res.status(500).json({ ok: false, error: "Failed to update UPI config" });
  }
};
