const mongoose = require("mongoose");
const Order = require("../models/orderModel");
const { Product } = require('../models/productModel');
const Payment = require('../models/paymentModel');
const { reserveStock, releaseStock } = require('../utils/stock');
const { getRazorpayInstance, getRazorpayErrorMessage } = require('../utils/razorpay');

const VALID_METHODS = ['COD', 'CARD', 'UPI', 'NET_BANKING', 'WALLET'];

exports.newOrder = async (req, res) => {
    try {
        const {
            orderItems,
            shippingInfo,
            paymentInfo,
        } = req.body;

        if (!Array.isArray(orderItems) || orderItems.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Cart is empty'
            });
        }

        const requiredShippingFields = ['address', 'city', 'state', 'country', 'pinCode', 'phoneNo'];
        if (!shippingInfo || requiredShippingFields.some((field) => !String(shippingInfo[field] || '').trim())) {
            return res.status(400).json({
                success: false,
                message: 'Complete shipping information is required'
            });
        }

        if (!paymentInfo || !VALID_METHODS.includes(paymentInfo.method)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid payment method'
            });
        }

        let subtotal = 0;
        const orderItemsToProceed = [];

        for (const item of orderItems) {
            if (!item.product || !mongoose.Types.ObjectId.isValid(item.product)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid product ID'
                });
            }

            const product = await Product.findById(item.product);

            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: 'Product Not Found'
                });
            }

            if (item.quantity < 1 || !Number.isInteger(item.quantity)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid quantity"
                });
            }

            if (product.stock < item.quantity) {
                return res.status(400).json({
                    success: false,
                    message: `${product.name} is out of stock`
                });
            }

            orderItemsToProceed.push({
                product: product._id,
                name: product.name,
                quantity: item.quantity,
                price: product.price,
                image: product.image || '',
            });
            subtotal += product.price * item.quantity;
        }

        // Calculate shipping price and tax
        const shippingCharges = subtotal >= 500 ? 0 : 50;
        const taxAmount = Number((subtotal * 0.18).toFixed(2));
        const totalPriceToBePaid = Number((subtotal + shippingCharges + taxAmount).toFixed(2));

        // Create order
        const order = await Order.create({
            user: req.user.id,
            orderItems: orderItemsToProceed,
            shippingInfo,
            itemsPrice: subtotal,
            tax: taxAmount,
            shippingPrice: shippingCharges,
            totalPrice: totalPriceToBePaid,
            paymentInfo: {
                method: paymentInfo.method,
                status: 'PENDING'
            }
        });

        // COD creates a pending payment record immediately and atomically reserves stock;
        // online payments create the gateway order & payment record via /api/payment/create.
        if (paymentInfo.method === 'COD') {
            try {
                await reserveStock(orderItemsToProceed);
            } catch (stockError) {
                await Order.findByIdAndDelete(order._id).catch(() => {});
                return res.status(stockError.statusCode || 400).json({
                    success: false,
                    message: stockError.message
                });
            }

            await Payment.create({
                order: order._id,
                user: req.user.id,
                amount: totalPriceToBePaid,
                method: 'COD',
                status: 'PENDING',
            });
        }

        res.status(201).json({
            success: true,
            order
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getMyorders = async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user.id })
            .populate("orderItems.product")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            orders,
            order: orders
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getOrderById = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid order ID'
            });
        }

        const order = await Order.findById(req.params.id).populate("orderItems.product");

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order Not Found'
            });
        }

        if (order.user.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Forbidden'
            });
        }

        res.status(200).json({
            success: true,
            message: "Order found successfully",
            order
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.cancelOrder = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        const order = await Order.findOne({
            _id: req.params.id,
            user: req.user.id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (['Shipped', 'Delivered', 'Cancelled', 'Returned'].includes(order.orderStatus)) {
            return res.status(400).json({
                success: false,
                message: "Order cannot be cancelled"
            });
        }

        const shouldRestoreStock =
            order.paymentInfo.method === 'COD' || order.paymentInfo.status === 'PAID';

        if (order.paymentInfo.status === 'PAID') {
            if (order.paymentInfo.method !== 'COD') {
                const paidPayment = await Payment.findOne({
                    order: order._id,
                    status: 'SUCCESS'
                });

                if (paidPayment?.gatewayPaymentId && process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
                    try {
                        const razorpay = getRazorpayInstance();
                        await razorpay.payments.refund(paidPayment.gatewayPaymentId, {
                            amount: Math.round(order.totalPrice * 100),
                            notes: { orderId: order._id.toString(), reason: 'Order cancelled by user' }
                        });
                    } catch (refundError) {
                        return res.status(502).json({
                            success: false,
                            message: getRazorpayErrorMessage(refundError, "Failed to initiate Razorpay refund")
                        });
                    }
                }
            }

            order.paymentInfo.status = 'REFUNDED';
            await Payment.updateMany(
                { order: order._id, status: 'SUCCESS' },
                { $set: { status: 'REFUNDED' } }
            );
        } else {
            await Payment.updateMany(
                { order: order._id, status: 'PENDING' },
                { $set: { status: 'FAILED', failureReason: 'Order cancelled by user' } }
            );
        }

        order.orderStatus = "Cancelled";
        await order.save();

        if (shouldRestoreStock) {
            await releaseStock(order.orderItems);
        }

        res.status(200).json({
            success: true,
            message: 'Order cancelled successfully',
            order
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};