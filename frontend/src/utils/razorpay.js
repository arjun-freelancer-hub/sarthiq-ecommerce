import {
    CREATE_PAYMENT,
    FAIL_PAYMENT,
    VERIFY_PAYMENT,
} from "../constants/api";

export function calculateOrderTotals(subtotal) {
    const shipping = subtotal >= 500 || subtotal === 0 ? 0 : 50;
    const tax = Number((subtotal * 0.18).toFixed(2));
    const total = Number((subtotal + shipping + tax).toFixed(2));
    return { subtotal, shipping, tax, total };
}

export function loadRazorpayScript() {
    if (window.Razorpay) {
        return Promise.resolve(true);
    }

    return new Promise((resolve) => {
        const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
        if (existing) {
            existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)), { once: true });
            existing.addEventListener("error", () => resolve(false), { once: true });
            return;
        }

        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => resolve(Boolean(window.Razorpay));
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });
}

async function recordPaymentFailure(token, payload) {
    try {
        await fetch(FAIL_PAYMENT, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(payload),
        });
    } catch {
        // Ignore network errors while recording failure
    }
}

export async function initiateRazorpayPayment({
    orderId,
    token,
    prefill = {},
    onSuccess,
    onFailure,
    onDismiss,
}) {
    const sdkLoaded = await loadRazorpayScript();
    if (!sdkLoaded) {
        throw new Error("Unable to load Razorpay Checkout SDK. Please check your connection.");
    }

    const createRes = await fetch(CREATE_PAYMENT, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderId }),
    });

    const createData = await createRes.json();
    if (!createRes.ok || !createData.success) {
        throw new Error(createData.message || "Failed to initiate payment");
    }

    const { razorpayOrder, key } = createData;
    if (!key || !razorpayOrder?.id) {
        throw new Error("Invalid payment gateway response from server");
    }

    const options = {
        key,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency || "INR",
        name: "Sarthiq",
        description: `Order #${orderId.slice(-8).toUpperCase()}`,
        order_id: razorpayOrder.id,
        prefill: {
            name: prefill.name || "",
            email: prefill.email || "",
            contact: prefill.contact || "",
        },
        theme: {
            color: "#6254d9",
        },
        handler: async function (response) {
            try {
                const verifyRes = await fetch(VERIFY_PAYMENT, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        razorpay_order_id: response.razorpay_order_id,
                        razorpay_payment_id: response.razorpay_payment_id,
                        razorpay_signature: response.razorpay_signature,
                    }),
                });

                const verifyData = await verifyRes.json();
                if (!verifyRes.ok || !verifyData.success) {
                    throw new Error(verifyData.message || "Payment verification failed");
                }

                onSuccess?.(verifyData);
            } catch (err) {
                onFailure?.(err.message || "Payment verification failed");
            }
        },
        modal: {
            ondismiss: function () {
                onDismiss?.();
            },
        },
    };

    const razorpayInstance = new window.Razorpay(options);
    razorpayInstance.on("payment.failed", async function (response) {
        const reason = response?.error?.description || "Payment failed";
        await recordPaymentFailure(token, {
            razorpay_order_id: razorpayOrder.id,
            orderId,
            reason,
        });
        onFailure?.(reason);
    });

    razorpayInstance.open();
}
