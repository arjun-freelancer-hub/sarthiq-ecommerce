import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/authContext.jsx";
import {
    CANCEL_ORDER,
    GET_MY_ORDERS,
    GET_MY_PAYMENTS,
} from "../constants/api.js";
import { initiateRazorpayPayment } from "../utils/razorpay.js";
import "../styles/orders.css";

function Orders() {
    const location = useLocation();
    const { token, user } = useAuth();

    const [orders, setOrders] = useState([]);
    const [paymentsByOrder, setPaymentsByOrder] = useState({});
    const [loading, setLoading] = useState(() => Boolean(token));
    const [actionOrderId, setActionOrderId] = useState(null);
    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState(
        location.state?.successMessage || ""
    );

    const loadOrdersData = useCallback(async () => {
        if (!token) return null;

        const [ordersRes, paymentsRes] = await Promise.all([
            fetch(GET_MY_ORDERS, {
                headers: { Authorization: `Bearer ${token}` },
            }),
            fetch(GET_MY_PAYMENTS, {
                headers: { Authorization: `Bearer ${token}` },
            }),
        ]);

        const ordersData = await ordersRes.json();
        if (!ordersRes.ok) {
            throw new Error(ordersData.message || "Failed to fetch orders");
        }

        const paymentsMap = {};
        if (paymentsRes.ok) {
            const paymentsData = await paymentsRes.json();
            for (const payment of paymentsData.payments || []) {
                const orderId = payment.order?._id || payment.order;
                if (orderId && !paymentsMap[orderId]) {
                    paymentsMap[orderId] = payment;
                }
            }
        }

        return {
            orders: ordersData.orders || ordersData.order || [],
            paymentsMap,
        };
    }, [token]);

    const fetchOrdersAndPayments = useCallback(async () => {
        if (!token) return;
        try {
            setError("");
            const result = await loadOrdersData();
            if (result) {
                setOrders(result.orders);
                setPaymentsByOrder(result.paymentsMap);
            }
        } catch (err) {
            setError(err.message || "Unable to load orders");
        } finally {
            setLoading(false);
        }
    }, [token, loadOrdersData]);

    useEffect(() => {
        if (!token) return;
        let cancelled = false;

        loadOrdersData()
            .then((result) => {
                if (!cancelled && result) {
                    setOrders(result.orders);
                    setPaymentsByOrder(result.paymentsMap);
                    setError("");
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(err.message || "Unable to load orders");
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [token, loadOrdersData]);

    async function handlePayOrder(order) {
        setError("");
        setSuccessMessage("");
        setActionOrderId(order._id);

        try {
            await initiateRazorpayPayment({
                orderId: order._id,
                token,
                prefill: {
                    name: user?.name || "",
                    email: user?.email || "",
                    contact: order.shippingInfo?.phoneNo || "",
                },
                onSuccess: async (verifyData) => {
                    setActionOrderId(null);
                    setSuccessMessage(
                        `Payment verified for Order #${order._id.slice(-8).toUpperCase()} (Payment ID: ${verifyData.payment?.gatewayPaymentId || "Verified"}).`
                    );
                    await fetchOrdersAndPayments();
                },
                onFailure: async (reason) => {
                    setActionOrderId(null);
                    setError(`Payment failed: ${reason}`);
                    await fetchOrdersAndPayments();
                },
                onDismiss: () => {
                    setActionOrderId(null);
                },
            });
        } catch (err) {
            setActionOrderId(null);
            setError(err.message || "Failed to start payment");
        }
    }

    async function handleCancelOrder(orderId) {
        setError("");
        setSuccessMessage("");
        setActionOrderId(orderId);

        try {
            const response = await fetch(CANCEL_ORDER(orderId), {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || "Failed to cancel order");
            }

            setSuccessMessage(`Order #${orderId.slice(-8).toUpperCase()} cancelled.`);
            await fetchOrdersAndPayments();
        } catch (err) {
            setError(err.message || "Unable to cancel order");
        } finally {
            setActionOrderId(null);
        }
    }

    if (!token) {
        return (
            <section className="orders-page">
                <div className="orders-empty">
                    <h2>Login Required</h2>
                    <p>Sign in to view your orders and payment status.</p>
                    <Link to="/login" state={{ from: "/orders" }} className="orders-primary-link">
                        Go to Login
                    </Link>
                </div>
            </section>
        );
    }

    return (
        <section className="orders-page">
            <h1>My Orders</h1>

            {successMessage && (
                <div className="orders-alert orders-alert-success">{successMessage}</div>
            )}
            {error && (
                <div className="orders-alert orders-alert-error">{error}</div>
            )}

            {loading ? (
                <p>Loading your orders...</p>
            ) : orders.length === 0 ? (
                <div className="orders-empty">
                    <h2>No Orders Yet</h2>
                    <p>Explore products and place your first order.</p>
                    <Link to="/products" className="orders-primary-link">
                        Explore Products
                    </Link>
                </div>
            ) : (
                <div className="orders-list">
                    {orders.map((order) => {
                        const payment = paymentsByOrder[order._id];
                        const paymentStatus = order.paymentInfo?.status || "PENDING";
                        const canPayOnline =
                            order.paymentInfo?.method !== "COD" &&
                            paymentStatus !== "PAID" &&
                            order.orderStatus !== "Cancelled";
                        const canCancel = !["Shipped", "Delivered", "Cancelled", "Returned"].includes(
                            order.orderStatus
                        );
                        const isBusy = actionOrderId === order._id;

                        return (
                            <article className="order-card" key={order._id}>
                                <div className="order-header">
                                    <div>
                                        <h3>Order #{order._id.slice(-8).toUpperCase()}</h3>
                                        <small>
                                            Placed on{" "}
                                            {new Date(order.createdAt).toLocaleString()}
                                        </small>
                                    </div>

                                    <div className="order-badges">
                                        <span className={`badge badge-order-${order.orderStatus.toLowerCase()}`}>
                                            {order.orderStatus}
                                        </span>
                                        <span className={`badge badge-pay-${paymentStatus.toLowerCase()}`}>
                                            {order.paymentInfo?.method} · {paymentStatus}
                                        </span>
                                    </div>
                                </div>

                                <div className="order-items">
                                    {order.orderItems.map((item, index) => (
                                        <div className="order-item-row" key={`${order._id}-${index}`}>
                                            <span>
                                                {item.name} × {item.quantity}
                                            </span>
                                            <strong>
                                                ₹{(item.price * item.quantity).toFixed(2)}
                                            </strong>
                                        </div>
                                    ))}
                                </div>

                                <div className="order-meta">
                                    <div className="order-shipping">
                                        <strong>Delivery Address</strong>
                                        <p>
                                            {order.shippingInfo?.address}, {order.shippingInfo?.city},{" "}
                                            {order.shippingInfo?.state} - {order.shippingInfo?.pinCode},{" "}
                                            {order.shippingInfo?.country}
                                        </p>
                                        <p>Phone: {order.shippingInfo?.phoneNo}</p>
                                        {payment?.gatewayPaymentId && (
                                            <p>Payment ID: {payment.gatewayPaymentId}</p>
                                        )}
                                        {payment?.failureReason && paymentStatus === "FAILED" && (
                                            <p className="payment-failure-note">
                                                Last failure: {payment.failureReason}
                                            </p>
                                        )}
                                    </div>

                                    <div className="order-totals">
                                        <div>
                                            <span>Subtotal</span>
                                            <span>₹{Number(order.itemsPrice || 0).toFixed(2)}</span>
                                        </div>
                                        <div>
                                            <span>Shipping</span>
                                            <span>
                                                {order.shippingPrice === 0
                                                    ? "Free"
                                                    : `₹${Number(order.shippingPrice || 0).toFixed(2)}`}
                                            </span>
                                        </div>
                                        <div>
                                            <span>Tax</span>
                                            <span>₹{Number(order.tax || 0).toFixed(2)}</span>
                                        </div>
                                        <div className="order-grand-total">
                                            <strong>Total</strong>
                                            <strong>₹{Number(order.totalPrice || 0).toFixed(2)}</strong>
                                        </div>
                                    </div>
                                </div>

                                {(canPayOnline || canCancel) && (
                                    <div className="order-actions">
                                        {canPayOnline && (
                                            <button
                                                type="button"
                                                className="pay-now-btn"
                                                disabled={isBusy}
                                                onClick={() => handlePayOrder(order)}
                                            >
                                                {isBusy
                                                    ? "Processing..."
                                                    : paymentStatus === "FAILED"
                                                        ? "Retry Payment"
                                                        : "Pay Now"}
                                            </button>
                                        )}

                                        {canCancel && (
                                            <button
                                                type="button"
                                                className="cancel-order-btn"
                                                disabled={isBusy}
                                                onClick={() => handleCancelOrder(order._id)}
                                            >
                                                Cancel Order
                                            </button>
                                        )}
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
}

export default Orders;
