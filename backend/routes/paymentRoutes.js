const express = require("express");
const router = express.Router();

const {
    getRazorpayKey,
    createPayment,
    verifyPayment,
    markPaymentFailed,
    getPaymentByOrder,
    getMyPayments,
    getAllPaymentsAdmin,
    razorpayWebhook,
} = require("../controllers/paymentController");
const { isAuthenticated, isAdmin } = require("../middleware/auth");

router.route("/key").get(isAuthenticated, getRazorpayKey);
router.route("/create").post(isAuthenticated, createPayment);
router.route("/verify").post(isAuthenticated, verifyPayment);
router.route("/fail").post(isAuthenticated, markPaymentFailed);
router.route("/mine").get(isAuthenticated, getMyPayments);
router.route("/admin/all").get(isAuthenticated, isAdmin, getAllPaymentsAdmin);
router.route("/order/:orderId").get(isAuthenticated, getPaymentByOrder);
router.route("/webhook").post(razorpayWebhook);

module.exports = router;