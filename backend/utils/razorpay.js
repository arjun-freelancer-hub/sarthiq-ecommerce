const Razorpay = require("razorpay");

function getRazorpayInstance() {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
        throw new Error("Razorpay credentials are not configured");
    }
    return new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
    });
}

function getRazorpayErrorMessage(error, fallback) {
    return error?.error?.description || error?.message || fallback;
}

module.exports = { getRazorpayInstance, getRazorpayErrorMessage };
