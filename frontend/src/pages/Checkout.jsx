import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/authContext.jsx";
import { useCart } from "../context/context.jsx";
import { CREATE_ORDER } from "../constants/api.js";
import { calculateOrderTotals, initiateRazorpayPayment } from "../utils/razorpay.js";
import "../styles/checkout.css";

const PAYMENT_METHODS = [
    { value: "UPI", label: "UPI (GPay / PhonePe / Paytm)" },
    { value: "CARD", label: "Credit / Debit Card" },
    { value: "NET_BANKING", label: "Net Banking" },
    { value: "WALLET", label: "Wallets" },
    { value: "COD", label: "Cash on Delivery (COD)" },
];

function Checkout() {
    const navigate = useNavigate();
    const { token, user } = useAuth();
    const { cartItems, cartTotal, clearCart } = useCart();

    const [shippingInfo, setShippingInfo] = useState({
        address: user?.address || "",
        city: "",
        state: "",
        country: "India",
        pinCode: "",
        phoneNo: user?.phone || "",
    });
    const [paymentMethod, setPaymentMethod] = useState("UPI");
    const [createdOrder, setCreatedOrder] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [infoMessage, setInfoMessage] = useState("");

    const { shipping, tax, total } = calculateOrderTotals(cartTotal);

    function handleInputChange(event) {
        const { name, value } = event.target;
        setShippingInfo((prev) => ({ ...prev, [name]: value }));
    }

    async function startOnlinePayment(order) {
        setInfoMessage("");
        await initiateRazorpayPayment({
            orderId: order._id,
            token,
            prefill: {
                name: user?.name || "",
                email: user?.email || "",
                contact: shippingInfo.phoneNo,
            },
            onSuccess: (verifyData) => {
                clearCart();
                setLoading(false);
                navigate("/orders", {
                    state: {
                        successMessage: `Payment verified! Order #${order._id.slice(-8).toUpperCase()} confirmed (Payment ID: ${verifyData.payment?.gatewayPaymentId || "Verified"}).`,
                    },
                });
            },
            onFailure: (reason) => {
                setLoading(false);
                setError(`Payment failed: ${reason}. You can retry below or from My Orders.`);
            },
            onDismiss: () => {
                setLoading(false);
                setInfoMessage("Payment window closed. Your order is saved—you can retry payment now or from My Orders.");
            },
        });
    }

    async function handlePlaceOrder(event) {
        event.preventDefault();
        setError("");
        setInfoMessage("");

        if (!token) {
            navigate("/login");
            return;
        }

        try {
            setLoading(true);

            let order = createdOrder;
            if (!order) {
                const orderPayload = {
                    orderItems: cartItems.map((item) => ({
                        product: item.id || item._id,
                        name: item.name,
                        quantity: item.quantity,
                        price: item.price,
                        image: item.image || "",
                    })),
                    shippingInfo,
                    paymentInfo: {
                        method: paymentMethod,
                    },
                };

                const response = await fetch(CREATE_ORDER, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify(orderPayload),
                });

                const data = await response.json();
                if (!response.ok || !data.success) {
                    throw new Error(data.message || "Failed to place order");
                }

                order = data.order;
                setCreatedOrder(order);
            }

            if (order.paymentInfo?.method === "COD") {
                clearCart();
                setLoading(false);
                navigate("/orders", {
                    state: {
                        successMessage: `Order #${order._id.slice(-8).toUpperCase()} placed successfully with Cash on Delivery!`,
                    },
                });
                return;
            }

            await startOnlinePayment(order);
        } catch (err) {
            setLoading(false);
            setError(err.message || "Something went wrong during checkout");
        }
    }

    if (!token) {
        return (
            <section className="checkout-page">
                <div className="checkout-empty">
                    <h2>Please Login to Checkout</h2>
                    <p>Sign in to place your order and complete payment securely.</p>
                    <Link to="/login" state={{ from: "/checkout" }} className="checkout-primary-link">
                        Go to Login
                    </Link>
                </div>
            </section>
        );
    }

    if (cartItems.length === 0 && !createdOrder) {
        return (
            <section className="checkout-page">
                <div className="checkout-empty">
                    <h2>Your Cart is Empty</h2>
                    <p>Add some products before proceeding to checkout.</p>
                    <Link to="/products" className="checkout-primary-link">
                        Browse Products
                    </Link>
                </div>
            </section>
        );
    }

    const displayItems = createdOrder ? createdOrder.orderItems : cartItems;
    const displaySubtotal = createdOrder ? createdOrder.itemsPrice : cartTotal;
    const displayShipping = createdOrder ? createdOrder.shippingPrice : shipping;
    const displayTax = createdOrder ? createdOrder.tax : tax;
    const displayTotal = createdOrder ? createdOrder.totalPrice : total;

    return (
        <section className="checkout-page">
            <h1>Checkout</h1>

            {error && <div className="checkout-alert checkout-alert-error">{error}</div>}
            {infoMessage && <div className="checkout-alert checkout-alert-info">{infoMessage}</div>}

            <div className="checkout-layout">
                <form className="checkout-form-card" onSubmit={handlePlaceOrder}>
                    <h2>Shipping Information</h2>

                    <div className="checkout-field">
                        <label htmlFor="address">Street Address</label>
                        <input
                            id="address"
                            name="address"
                            type="text"
                            placeholder="House no, street, locality"
                            value={shippingInfo.address}
                            onChange={handleInputChange}
                            disabled={Boolean(createdOrder)}
                            required
                        />
                    </div>

                    <div className="checkout-row">
                        <div className="checkout-field">
                            <label htmlFor="city">City</label>
                            <input
                                id="city"
                                name="city"
                                type="text"
                                placeholder="City"
                                value={shippingInfo.city}
                                onChange={handleInputChange}
                                disabled={Boolean(createdOrder)}
                                required
                            />
                        </div>

                        <div className="checkout-field">
                            <label htmlFor="state">State</label>
                            <input
                                id="state"
                                name="state"
                                type="text"
                                placeholder="State"
                                value={shippingInfo.state}
                                onChange={handleInputChange}
                                disabled={Boolean(createdOrder)}
                                required
                            />
                        </div>
                    </div>

                    <div className="checkout-row">
                        <div className="checkout-field">
                            <label htmlFor="country">Country</label>
                            <input
                                id="country"
                                name="country"
                                type="text"
                                placeholder="Country"
                                value={shippingInfo.country}
                                onChange={handleInputChange}
                                disabled={Boolean(createdOrder)}
                                required
                            />
                        </div>

                        <div className="checkout-field">
                            <label htmlFor="pinCode">Pin Code</label>
                            <input
                                id="pinCode"
                                name="pinCode"
                                type="text"
                                placeholder="6-digit PIN code"
                                value={shippingInfo.pinCode}
                                onChange={handleInputChange}
                                disabled={Boolean(createdOrder)}
                                required
                            />
                        </div>
                    </div>

                    <div className="checkout-field">
                        <label htmlFor="phoneNo">Phone Number</label>
                        <input
                            id="phoneNo"
                            name="phoneNo"
                            type="tel"
                            placeholder="10-digit phone number"
                            value={shippingInfo.phoneNo}
                            onChange={handleInputChange}
                            disabled={Boolean(createdOrder)}
                            required
                        />
                    </div>

                    <h2 className="payment-section-title">Payment Method</h2>
                    <div className="payment-methods">
                        {PAYMENT_METHODS.map((method) => (
                            <label
                                key={method.value}
                                className={`payment-option ${paymentMethod === method.value ? "selected" : ""}`}
                            >
                                <input
                                    type="radio"
                                    name="paymentMethod"
                                    value={method.value}
                                    checked={paymentMethod === method.value}
                                    onChange={(e) => setPaymentMethod(e.target.value)}
                                    disabled={Boolean(createdOrder)}
                                />
                                <span>{method.label}</span>
                            </label>
                        ))}
                    </div>

                    <button
                        type="submit"
                        className="checkout-submit-btn"
                        disabled={loading}
                    >
                        {loading
                            ? "Processing..."
                            : createdOrder
                                ? `Retry Payment (₹${displayTotal.toFixed(2)})`
                                : paymentMethod === "COD"
                                    ? `Place COD Order (₹${displayTotal.toFixed(2)})`
                                    : `Proceed to Pay ₹${displayTotal.toFixed(2)}`}
                    </button>

                    {createdOrder && (
                        <div className="checkout-secondary-actions">
                            <Link to="/orders">View in My Orders</Link>
                        </div>
                    )}
                </form>

                <aside className="checkout-summary-card">
                    <h2>Order Summary</h2>

                    <div className="checkout-items-list">
                        {displayItems.map((item) => (
                            <div
                                className="checkout-summary-item"
                                key={item.id || item.product || item._id}
                            >
                                <div>
                                    <strong>{item.name}</strong>
                                    <small>Qty: {item.quantity}</small>
                                </div>
                                <span>₹{(item.price * item.quantity).toFixed(2)}</span>
                            </div>
                        ))}
                    </div>

                    <div className="checkout-summary-row">
                        <span>Subtotal</span>
                        <strong>₹{displaySubtotal.toFixed(2)}</strong>
                    </div>

                    <div className="checkout-summary-row">
                        <span>Delivery</span>
                        <strong>{displayShipping === 0 ? "Free" : `₹${displayShipping}`}</strong>
                    </div>

                    <div className="checkout-summary-row">
                        <span>Tax (18% GST)</span>
                        <strong>₹{displayTax.toFixed(2)}</strong>
                    </div>

                    <div className="checkout-summary-total">
                        <span>Total</span>
                        <strong>₹{displayTotal.toFixed(2)}</strong>
                    </div>
                </aside>
            </div>
        </section>
    );
}

export default Checkout;
