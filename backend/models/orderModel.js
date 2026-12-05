const mongoose = require('mongoose');

const orderSchema = mongoose.Schema({
    shippingInfo: {
        address: {
            type: String,
            required: [true, 'Address is required']
        },
        city: {
            type: String,
            required: [true, 'City is required']
        },
        state: {
            type: String,
            required: [true, 'State is required']
        },
        country: {
            type: String,
            required: [true, 'Country is required']
        },
        pinCode: {
            type: String,
            required: [true, 'Pin Code is required']
        },
        phoneNo: {
            type: String,
            required: [true, 'Phone Number is required']
        }
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    orderItems: [
        {
            name: {
                type: String,
                required: true
            },
            quantity: {
                type: Number,
                required: true
            },
            price: {
                type: Number,
                required: true
            },
            image: {
                type: String,
                default: ''
            },
            product: {
                type: mongoose.Schema.Types.ObjectId,
                required: true,
                ref: 'Product'
            }
        }
    ],
    paymentInfo: {
        method: {
            type: String,
            enum: ['COD', 'UPI', 'CARD', 'NET_BANKING', 'WALLET'],
            required: true
        },
        status: {
            type: String,
            enum: ['PENDING', 'FAILED', 'REFUNDED', 'PAID'],
            default: 'PENDING'
        },

    },
    itemsPrice: {
        type: Number,
        required: true,
        default: 0
    },
    tax: {
        type: Number,
        required: true,
        default: 0
    },
    shippingPrice: {
        type: Number,
        required: true,
        default: 0
    },
    totalPrice: {
        type: Number,
        required: true,
        default: 0
    },
    orderStatus: {
        type: String,
        required: true,
        default: 'Processing',
        enum: ['Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned', 'Placed']
    },
    deliveredAt: {
        type: Date
    },
    paidAt: {
        type: Date
    },
}, { timestamps: true })

module.exports = mongoose.model("Order", orderSchema);