const express = require("express");
const router = express.Router();
const paymentController = require("../../../controller/paymentController");
const { authMiddleware, adminOnly } = require("../../../middlewares/authMiddleware");

router.use(authMiddleware, adminOnly);

router.get("/", paymentController.adminListPayments);
router.get("/upi-config", paymentController.adminGetUpiConfig);
router.put("/upi-config", paymentController.adminUpdateUpiConfig);
router.post("/:id/approve", paymentController.adminApprovePayment);
router.post("/:id/reject", paymentController.adminRejectPayment);

module.exports = router;
