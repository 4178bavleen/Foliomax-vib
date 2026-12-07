const express = require("express");
const router = express.Router();
const paymentController = require("../controller/paymentController");
const { authMiddleware } = require("../middlewares/authMiddleware");

router.post(
  "/upi/initiate",
  authMiddleware,
  paymentController.initiateUpiPayment
);

router.post(
  "/upi/submit-utr",
  authMiddleware,
  paymentController.submitUtr
);

router.get(
  "/subscription-status",
  authMiddleware,
  paymentController.getSubscriptionStatus
);

module.exports = router;
