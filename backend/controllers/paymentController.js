
const mongoose = require("mongoose");
const crypto = require("crypto");
const Order = require("../models/orderModel");
const Payment = require("../models/paymentModel");
const { reserveStock } = require("../utils/stock");
const { getRazorpayInstance, getRazorpayErrorMessage: getErrorMessage } = require("../utils/razorpay");

function verifyHmacSignature(payload, signature, secret) {
    if (!signature || !secret) return false;
    const expectedSignature = crypto
        .createHmac("sha256", secret)
        .update(payload)
        .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "utf8");
    const actualBuffer = Buffer.from(String(signature), "utf8");
    if (expectedBuffer.length !== actualBuffer.length) {
        return false;
    }
    return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
}

async function markOrderPaid(order) {
    if (!order) return;
    const wasPaid = order.paymentInfo.status === "PAID";
    if (!wasPaid) {
        await reserveStock(order.orderItems);
    }

    order.paymentInfo.status = "PAID";
    order.paidAt = order.paidAt || new Date();
    if (order.orderStatus === "Processing") {
        order.orderStatus = "Placed";
    }
    await order.save();
}

exports.getRazorpayKey = async (req, res) => {
    const key = process.env.RAZORPAY_KEY_ID;
    if (!key) {
        return res.status(500).json({
            success: false,
            message: "Razorpay key is not configured",
        });
    }
    res.status(200).json({
        success: true,
        key,
    });
};

exports.createPayment = async (req, res) => {
    try {
        const { orderId } = req.body || {};

        if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Valid orderId is required",
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            user: req.user.id,
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        if (order.orderStatus === "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cannot pay for a cancelled order",
            });
        }

        if (order.paymentInfo.method === "COD") {
            return res.status(400).json({
                success: false,
                message: "COD does not require online payment",
            });
        }

        if (order.paymentInfo.status === "PAID") {
            return res.status(400).json({
                success: false,
                message: "Payment already completed",
            });
        }

        const amountInPaise = Math.round(order.totalPrice * 100);
        if (!Number.isFinite(amountInPaise) || amountInPaise < 100) {
            return res.status(400).json({
                success: false,
                message: "Invalid order amount for online payment",
            });
        }

        const razorpay = getRazorpayInstance();
        const razorpayOrder = await razorpay.orders.create({
            amount: amountInPaise,
            currency: "INR",
            receipt: order._id.toString(),
            notes: {
                orderId: order._id.toString(),
                userId: String(req.user.id),
            },
        });

        let payment = await Payment.findOne({
            order: order._id,
            user: req.user.id,
            status: "PENDING",
        });

        if (payment) {
            payment.gatewayOrderId = razorpayOrder.id;
            payment.amount = order.totalPrice;
            payment.method = order.paymentInfo.method;
            await payment.save();
        } else {
            payment = await Payment.create({
                order: order._id,
                user: req.user.id,
                amount: order.totalPrice,
                method: order.paymentInfo.method,
                gatewayOrderId: razorpayOrder.id,
                status: "PENDING",
            });
        }

        if (order.paymentInfo.status === "FAILED") {
            order.paymentInfo.status = "PENDING";
            await order.save();
        }

        res.status(200).json({
            success: true,
            key: process.env.RAZORPAY_KEY_ID,
            razorpayOrder,
            payment,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: getErrorMessage(error, "Failed to create payment order"),
        });
    }
};

exports.verifyPayment = async (req, res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
        } = req.body || {};

        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({
                success: false,
                message: "razorpay_order_id, razorpay_payment_id, and razorpay_signature are required",
            });
        }

        const payment = await Payment.findOne({
            gatewayOrderId: razorpay_order_id,
            user: req.user.id,
        });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment not found",
            });
        }

        const order = await Order.findById(payment.order);
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Associated order not found",
            });
        }

        if (payment.status === "SUCCESS") {
            if (order.paymentInfo.status !== "PAID") {
                order.paymentInfo.status = "PAID";
                order.paidAt = order.paidAt || new Date();
                await order.save();
            }
            return res.status(200).json({
                success: true,
                message: "Payment already verified",
                payment,
                order,
            });
        }

        const body = `${razorpay_order_id}|${razorpay_payment_id}`;
        const isValidSignature = verifyHmacSignature(
            body,
            razorpay_signature,
            process.env.RAZORPAY_KEY_SECRET
        );

        if (!isValidSignature) {
            payment.status = "FAILED";
            payment.failureReason = "Invalid payment signature";
            await payment.save();

            if (order.paymentInfo.status !== "PAID") {
                order.paymentInfo.status = "FAILED";
                await order.save();
            }

            return res.status(400).json({
                success: false,
                message: "Invalid payment signature",
            });
        }

        await markOrderPaid(order);

        payment.status = "SUCCESS";
        payment.gatewayPaymentId = razorpay_payment_id;
        payment.gatewaySignature = razorpay_signature;
        payment.transactionId = razorpay_payment_id;
        payment.failureReason = undefined;
        await payment.save();

        res.status(200).json({
            success: true,
            message: "Payment verified successfully",
            payment,
            order,
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: getErrorMessage(error, "Failed to verify payment"),
        });
    }
};

exports.markPaymentFailed = async (req, res) => {
    try {
        const { razorpay_order_id, orderId, reason } = req.body || {};

        if (!razorpay_order_id && (!orderId || !mongoose.Types.ObjectId.isValid(orderId))) {
            return res.status(400).json({
                success: false,
                message: "razorpay_order_id or valid orderId is required",
            });
        }

        const query = { user: req.user.id };
        if (razorpay_order_id) {
            query.gatewayOrderId = razorpay_order_id;
        } else {
            query.order = orderId;
        }

        const payment = await Payment.findOne(query).sort({ createdAt: -1 });
        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment not found",
            });
        }

        if (payment.status === "SUCCESS") {
            return res.status(400).json({
                success: false,
                message: "Payment has already succeeded",
            });
        }

        payment.status = "FAILED";
        payment.failureReason = reason || "Payment failed or cancelled";
        await payment.save();

        const order = await Order.findById(payment.order);
        if (order && order.paymentInfo.status !== "PAID") {
            order.paymentInfo.status = "FAILED";
            await order.save();
        }

        res.status(200).json({
            success: true,
            message: "Payment failure recorded",
            payment,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: getErrorMessage(error, "Failed to update payment status"),
        });
    }
};

exports.getPaymentByOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID",
            });
        }

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        if (order.user.toString() !== req.user.id && req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Forbidden",
            });
        }

        const payments = await Payment.find({ order: order._id }).sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            payments,
            payment: payments[0] || null,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: getErrorMessage(error, "Failed to fetch payment"),
        });
    }
};

exports.getMyPayments = async (req, res) => {
    try {
        const payments = await Payment.find({ user: req.user.id })
            .populate("order", "totalPrice orderStatus paymentInfo createdAt")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            payments,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: getErrorMessage(error, "Failed to fetch payments"),
        });
    }
};

exports.getAllPaymentsAdmin = async (req, res) => {
    try {
        const payments = await Payment.find({})
            .populate("user", "name email")
            .populate("order", "totalPrice orderStatus paymentInfo shippingInfo createdAt")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: payments.length,
            payments,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: getErrorMessage(error, "Failed to fetch all payments"),
        });
    }
};

exports.razorpayWebhook = async (req, res) => {
    try {
        const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
        if (!webhookSecret) {
            return res.status(500).json({
                success: false,
                message: "Webhook secret is not configured",
            });
        }

        const signature = req.headers["x-razorpay-signature"];
        const payload = req.rawBody ? req.rawBody.toString("utf8") : JSON.stringify(req.body);

        if (!verifyHmacSignature(payload, signature, webhookSecret)) {
            return res.status(400).json({
                success: false,
                message: "Invalid webhook signature",
            });
        }

        const event = req.body?.event;
        const paymentEntity = req.body?.payload?.payment?.entity;

        if (!paymentEntity?.order_id) {
            return res.status(200).json({ success: true, received: true });
        }

        const payment = await Payment.findOne({ gatewayOrderId: paymentEntity.order_id });
        if (!payment) {
            return res.status(200).json({ success: true, received: true });
        }

        const order = await Order.findById(payment.order);

        if (event === "payment.captured" && payment.status !== "SUCCESS") {
            payment.status = "SUCCESS";
            payment.gatewayPaymentId = paymentEntity.id;
            payment.transactionId = paymentEntity.id;
            payment.failureReason = undefined;
            await payment.save();

            await markOrderPaid(order);
        } else if (event === "payment.failed" && payment.status !== "SUCCESS") {
            payment.status = "FAILED";
            payment.gatewayPaymentId = paymentEntity.id;
            payment.failureReason = paymentEntity.error_description || "Payment failed";
            await payment.save();

            if (order && order.paymentInfo.status !== "PAID") {
                order.paymentInfo.status = "FAILED";
                await order.save();
            }
        }

        res.status(200).json({ success: true, received: true });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: getErrorMessage(error, "Webhook processing failed"),
        });
    }
};