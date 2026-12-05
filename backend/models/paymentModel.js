const mongoose = require('mongoose')

const paymentSchema = mongoose.Schema({
    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        required: true
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    amount: {
        type: Number,
        required: true
    },
    method: {
        type: String,
        enum: ['COD', 'UPI', 'CARD', 'NET_BANKING', 'WALLET'],
        required: true
    },
    status: {
        type: String,
        enum: ['PENDING', 'SUCCESS', 'FAILED', 'REFUNDED'],
        default: 'PENDING',
        required: true
    },
    transactionId: String,
    gatewayOrderId: String,
    gatewayPaymentId: String,
    gatewaySignature: String,
    failureReason: String
}, { timestamps: true })

module.exports = mongoose.model('Payment', paymentSchema)