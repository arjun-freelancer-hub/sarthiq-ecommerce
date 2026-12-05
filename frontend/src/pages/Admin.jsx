import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    ADMIN_ALL_ORDERS,
    ADMIN_ALL_PAYMENTS,
    ADMIN_UPDATE_ORDER_STATUS,
    CREATE_PRODUCT,
    DELETE_PRODUCT,
    GET_ALL_PRODUCTS,
    UPDATE_PRODUCT,
} from "../constants/api.js";
import { useAuth } from "../context/authContext.jsx";
import "../styles/admin.css";

const ORDER_STATUSES = ["Processing", "Placed", "Shipped", "Delivered", "Cancelled", "Returned"];
const CATEGORIES = ["Electronics", "Stationery", "Accessories", "Lifestyle"];

const EMPTY_PRODUCT_FORM = {
    name: "",
    category: "Electronics",
    price: "",
    offerPrice: "",
    stock: "10",
    image: "",
    description: "",
    featured: false,
};

function Admin() {
    const { token, user, isAuthenticated } = useAuth();
    const isAdmin = user?.role === "admin";

    const [activeTab, setActiveTab] = useState("products");
    const [products, setProducts] = useState([]);
    const [orders, setOrders] = useState([]);
    const [payments, setPayments] = useState([]);

    const [loading, setLoading] = useState(() => Boolean(token && isAdmin));
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
    const [editingProductId, setEditingProductId] = useState(null);
    const [savingProduct, setSavingProduct] = useState(false);

    const [orderFilter, setOrderFilter] = useState("All");
    const [paymentFilter, setPaymentFilter] = useState("All");
    const [statusDrafts, setStatusDrafts] = useState({});
    const [updatingOrderId, setUpdatingOrderId] = useState(null);

    const fetchAdminData = useCallback(async () => {
        if (!token || !isAdmin) return null;

        const [productsRes, ordersRes, paymentsRes] = await Promise.all([
            fetch(GET_ALL_PRODUCTS),
            fetch(ADMIN_ALL_ORDERS, { headers: { Authorization: `Bearer ${token}` } }),
            fetch(ADMIN_ALL_PAYMENTS, { headers: { Authorization: `Bearer ${token}` } }),
        ]);

        const productsData = await productsRes.json();
        const ordersData = await ordersRes.json();
        const paymentsData = await paymentsRes.json();

        if (!ordersRes.ok) throw new Error(ordersData.message || "Failed to load orders");
        if (!paymentsRes.ok) throw new Error(paymentsData.message || "Failed to load payments");

        const loadedOrders = ordersData.orders || [];
        const drafts = {};
        for (const order of loadedOrders) {
            drafts[order._id] = order.orderStatus;
        }

        return {
            products: Array.isArray(productsData) ? productsData : [],
            orders: loadedOrders,
            payments: paymentsData.payments || [],
            drafts,
        };
    }, [token, isAdmin]);

    const reloadAll = useCallback(async () => {
        try {
            setError("");
            const data = await fetchAdminData();
            if (data) {
                setProducts(data.products);
                setOrders(data.orders);
                setPayments(data.payments);
                setStatusDrafts(data.drafts);
            }
        } catch (err) {
            setError(err.message || "Unable to refresh admin data");
        } finally {
            setLoading(false);
        }
    }, [fetchAdminData]);

    useEffect(() => {
        if (!token || !isAdmin) return;
        let cancelled = false;

        fetchAdminData()
            .then((data) => {
                if (!cancelled && data) {
                    setProducts(data.products);
                    setOrders(data.orders);
                    setPayments(data.payments);
                    setStatusDrafts(data.drafts);
                    setError("");
                }
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || "Unable to load admin panel");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [token, isAdmin, fetchAdminData]);

    function handleFormChange(event) {
        const { name, value, type, checked } = event.target;
        setProductForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    }

    function startEditProduct(product) {
        setEditingProductId(product._id);
        setProductForm({
            name: product.name || "",
            category: product.category || "Electronics",
            price: String(product.price ?? ""),
            offerPrice: String(product.offerPrice ?? product.price ?? ""),
            stock: String(product.stock ?? 0),
            image: product.image || "",
            description: product.description || "",
            featured: Boolean(product.featured),
        });
        setSuccess("");
        setError("");
    }

    function cancelEdit() {
        setEditingProductId(null);
        setProductForm(EMPTY_PRODUCT_FORM);
    }

    async function handleSaveProduct(event) {
        event.preventDefault();
        setError("");
        setSuccess("");
        setSavingProduct(true);

        try {
            const payload = {
                name: productForm.name.trim(),
                category: productForm.category,
                price: Number(productForm.price),
                offerPrice: Number(productForm.offerPrice || productForm.price),
                stock: Number(productForm.stock || 0),
                image: productForm.image.trim(),
                description: productForm.description.trim(),
                featured: productForm.featured,
            };

            const url = editingProductId ? UPDATE_PRODUCT(editingProductId) : CREATE_PRODUCT;
            const method = editingProductId ? "PUT" : "POST";

            const res = await fetch(url, {
                method,
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.message || "Failed to save product");
            }

            setSuccess(editingProductId ? "Product updated successfully!" : "Product created successfully!");
            cancelEdit();
            await reloadAll();
        } catch (err) {
            setError(err.message || "Error saving product");
        } finally {
            setSavingProduct(false);
        }
    }

    async function handleDeleteProduct(productId, productName) {
        setError("");
        setSuccess("");

        try {
            const res = await fetch(DELETE_PRODUCT(productId), {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Failed to delete product");

            setSuccess(`Deleted "${productName}".`);
            await reloadAll();
        } catch (err) {
            setError(err.message || "Error deleting product");
        }
    }

    async function handleUpdateDelivery(orderId) {
        const nextStatus = statusDrafts[orderId];
        if (!nextStatus) return;

        setError("");
        setSuccess("");
        setUpdatingOrderId(orderId);

        try {
            const res = await fetch(ADMIN_UPDATE_ORDER_STATUS(orderId), {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ orderStatus: nextStatus }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Failed to update delivery status");

            setSuccess(`Order #${orderId.slice(-8).toUpperCase()} updated to ${nextStatus}.`);
            await reloadAll();
        } catch (err) {
            setError(err.message || "Failed to update order status");
        } finally {
            setUpdatingOrderId(null);
        }
    }

    if (!isAuthenticated) {
        return (
            <section className="admin-page">
                <div className="admin-guard-card">
                    <h2>Admin Login Required</h2>
                    <p>Sign in with an administrator account to manage products, payments, and deliveries.</p>
                    <Link to="/login" state={{ from: "/admin" }} className="admin-primary-btn">
                        Go to Login
                    </Link>
                </div>
            </section>
        );
    }

    if (!isAdmin) {
        return (
            <section className="admin-page">
                <div className="admin-guard-card">
                    <h2>Admin Access Required</h2>
                    <p>
                        Your current account ({user?.email}) has role <strong>{user?.role || "user"}</strong>.
                        Only users with role <strong>admin</strong> can access the Admin Panel.
                    </p>
                    <Link to="/" className="admin-primary-btn">
                        Back to Store
                    </Link>
                </div>
            </section>
        );
    }

    const paidRevenue = payments
        .filter((p) => p.status === "SUCCESS")
        .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const pendingDeliveries = orders.filter(
        (o) => !["Delivered", "Cancelled", "Returned"].includes(o.orderStatus)
    ).length;

    const filteredOrders =
        orderFilter === "All"
            ? orders
            : orders.filter((o) => o.orderStatus === orderFilter);

    const filteredPayments =
        paymentFilter === "All"
            ? payments
            : payments.filter((p) => p.status === paymentFilter);

    return (
        <section className="admin-page">
            <div className="admin-top-bar">
                <div>
                    <h1>Admin Panel</h1>
                    <p>Manage store products, delivery statuses, and payment transactions.</p>
                </div>
                <button type="button" className="admin-refresh-btn" onClick={reloadAll}>
                    Refresh Data
                </button>
            </div>

            {error && <div className="admin-alert admin-alert-error">{error}</div>}
            {success && <div className="admin-alert admin-alert-success">{success}</div>}

            <div className="admin-stats-grid">
                <div className="admin-stat-card">
                    <span>Collected Revenue</span>
                    <strong>₹{paidRevenue.toFixed(2)}</strong>
                </div>
                <div className="admin-stat-card">
                    <span>Total Orders</span>
                    <strong>{orders.length}</strong>
                </div>
                <div className="admin-stat-card">
                    <span>Pending Deliveries</span>
                    <strong>{pendingDeliveries}</strong>
                </div>
                <div className="admin-stat-card">
                    <span>Catalog Products</span>
                    <strong>{products.length}</strong>
                </div>
            </div>

            <div className="admin-tabs">
                <button
                    type="button"
                    className={activeTab === "products" ? "active" : ""}
                    onClick={() => setActiveTab("products")}
                >
                    Products ({products.length})
                </button>
                <button
                    type="button"
                    className={activeTab === "delivery" ? "active" : ""}
                    onClick={() => setActiveTab("delivery")}
                >
                    Delivery & Orders ({orders.length})
                </button>
                <button
                    type="button"
                    className={activeTab === "payments" ? "active" : ""}
                    onClick={() => setActiveTab("payments")}
                >
                    Payments ({payments.length})
                </button>
            </div>

            {loading ? (
                <p>Loading admin data...</p>
            ) : activeTab === "products" ? (
                <div className="admin-products-layout">
                    <form className="admin-card" onSubmit={handleSaveProduct}>
                        <h2>{editingProductId ? "Edit Product" : "Add New Product"}</h2>

                        <div className="admin-field">
                            <label htmlFor="prod-name">Product Name</label>
                            <input
                                id="prod-name"
                                name="name"
                                type="text"
                                value={productForm.name}
                                onChange={handleFormChange}
                                required
                            />
                        </div>

                        <div className="admin-row">
                            <div className="admin-field">
                                <label htmlFor="prod-category">Category</label>
                                <select
                                    id="prod-category"
                                    name="category"
                                    value={productForm.category}
                                    onChange={handleFormChange}
                                >
                                    {CATEGORIES.map((cat) => (
                                        <option key={cat} value={cat}>
                                            {cat}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="admin-field">
                                <label htmlFor="prod-stock">Stock</label>
                                <input
                                    id="prod-stock"
                                    name="stock"
                                    type="number"
                                    min="0"
                                    value={productForm.stock}
                                    onChange={handleFormChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="admin-row">
                            <div className="admin-field">
                                <label htmlFor="prod-price">Selling Price (₹)</label>
                                <input
                                    id="prod-price"
                                    name="price"
                                    type="number"
                                    min="1"
                                    value={productForm.price}
                                    onChange={handleFormChange}
                                    required
                                />
                            </div>

                            <div className="admin-field">
                                <label htmlFor="prod-offer">MRP / Offer Price (₹)</label>
                                <input
                                    id="prod-offer"
                                    name="offerPrice"
                                    type="number"
                                    min="1"
                                    value={productForm.offerPrice}
                                    onChange={handleFormChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="admin-field">
                            <label htmlFor="prod-image">Image URL</label>
                            <input
                                id="prod-image"
                                name="image"
                                type="url"
                                placeholder="https://..."
                                value={productForm.image}
                                onChange={handleFormChange}
                            />
                        </div>

                        <div className="admin-field">
                            <label htmlFor="prod-desc">Description</label>
                            <textarea
                                id="prod-desc"
                                name="description"
                                rows="3"
                                value={productForm.description}
                                onChange={handleFormChange}
                            />
                        </div>

                        <label className="admin-checkbox">
                            <input
                                type="checkbox"
                                name="featured"
                                checked={productForm.featured}
                                onChange={handleFormChange}
                            />
                            <span>Show in Featured Products</span>
                        </label>

                        <div className="admin-form-actions">
                            <button type="submit" className="admin-primary-btn" disabled={savingProduct}>
                                {savingProduct
                                    ? "Saving..."
                                    : editingProductId
                                        ? "Update Product"
                                        : "Create Product"}
                            </button>
                            {editingProductId && (
                                <button type="button" className="admin-secondary-btn" onClick={cancelEdit}>
                                    Cancel Edit
                                </button>
                            )}
                        </div>
                    </form>

                    <div className="admin-card">
                        <h2>Product Inventory</h2>
                        {products.length === 0 ? (
                            <p className="admin-muted">No products in catalog.</p>
                        ) : (
                            <div className="admin-list">
                                {products.map((product) => (
                                    <div className="admin-item-row" key={product._id}>
                                        <div className="admin-item-info">
                                            <strong>{product.name}</strong>
                                            <small>
                                                {product.category} · ₹{product.price} ·{" "}
                                                <span className={product.stock <= 5 ? "low-stock" : ""}>
                                                    Stock: {product.stock}
                                                </span>
                                                {product.featured ? " · Featured" : ""}
                                            </small>
                                        </div>
                                        <div className="admin-item-actions">
                                            <button
                                                type="button"
                                                className="admin-secondary-btn"
                                                onClick={() => startEditProduct(product)}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                className="admin-danger-btn"
                                                onClick={() => handleDeleteProduct(product._id, product.name)}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            ) : activeTab === "delivery" ? (
                <div className="admin-card">
                    <div className="admin-section-header">
                        <h2>Delivery & Order Management</h2>
                        <select value={orderFilter} onChange={(e) => setOrderFilter(e.target.value)}>
                            <option value="All">All Statuses</option>
                            {ORDER_STATUSES.map((status) => (
                                <option key={status} value={status}>
                                    {status}
                                </option>
                            ))}
                        </select>
                    </div>

                    {filteredOrders.length === 0 ? (
                        <p className="admin-muted">No orders match the selected filter.</p>
                    ) : (
                        <div className="admin-list">
                            {filteredOrders.map((order) => (
                                <div className="admin-order-card" key={order._id}>
                                    <div className="admin-order-top">
                                        <div>
                                            <strong>Order #{order._id.slice(-8).toUpperCase()}</strong>
                                            <small>
                                                Customer: {order.user?.name || "Unknown"} ({order.user?.email || "N/A"})
                                            </small>
                                            <small>
                                                Address: {order.shippingInfo?.address}, {order.shippingInfo?.city},{" "}
                                                {order.shippingInfo?.state} - {order.shippingInfo?.pinCode} · Phone:{" "}
                                                {order.shippingInfo?.phoneNo}
                                            </small>
                                            <small>
                                                Items:{" "}
                                                {order.orderItems
                                                    .map((item) => `${item.name} × ${item.quantity}`)
                                                    .join(", ")}
                                            </small>
                                            {order.deliveredAt && (
                                                <small>
                                                    Delivered on: {new Date(order.deliveredAt).toLocaleString()}
                                                </small>
                                            )}
                                        </div>

                                        <div className="admin-order-right">
                                            <strong>₹{Number(order.totalPrice || 0).toFixed(2)}</strong>
                                            <span className={`admin-pill pill-${(order.paymentInfo?.status || "pending").toLowerCase()}`}>
                                                {order.paymentInfo?.method} · {order.paymentInfo?.status || "PENDING"}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="admin-delivery-controls">
                                        <label htmlFor={`status-${order._id}`}>Delivery Status:</label>
                                        <select
                                            id={`status-${order._id}`}
                                            value={statusDrafts[order._id] || order.orderStatus}
                                            onChange={(e) =>
                                                setStatusDrafts((prev) => ({
                                                    ...prev,
                                                    [order._id]: e.target.value,
                                                }))
                                            }
                                        >
                                            {ORDER_STATUSES.map((status) => (
                                                <option key={status} value={status}>
                                                    {status}
                                                </option>
                                            ))}
                                        </select>
                                        <button
                                            type="button"
                                            className="admin-primary-btn"
                                            disabled={
                                                updatingOrderId === order._id ||
                                                statusDrafts[order._id] === order.orderStatus
                                            }
                                            onClick={() => handleUpdateDelivery(order._id)}
                                        >
                                            {updatingOrderId === order._id ? "Updating..." : "Update Delivery"}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            ) : (
                <div className="admin-card">
                    <div className="admin-section-header">
                        <h2>Payment Transactions</h2>
                        <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
                            <option value="All">All Payments</option>
                            <option value="SUCCESS">SUCCESS</option>
                            <option value="PENDING">PENDING</option>
                            <option value="FAILED">FAILED</option>
                            <option value="REFUNDED">REFUNDED</option>
                        </select>
                    </div>

                    {filteredPayments.length === 0 ? (
                        <p className="admin-muted">No payment records match the selected filter.</p>
                    ) : (
                        <div className="admin-table-wrap">
                            <table className="admin-table">
                                <thead>
                                    <tr>
                                        <th>Order</th>
                                        <th>Customer</th>
                                        <th>Method</th>
                                        <th>Amount</th>
                                        <th>Status</th>
                                        <th>Gateway IDs</th>
                                        <th>Date</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredPayments.map((payment) => (
                                        <tr key={payment._id}>
                                            <td>#{(payment.order?._id || payment.order || "").slice(-8).toUpperCase()}</td>
                                            <td>
                                                <div>{payment.user?.name || "Unknown"}</div>
                                                <small>{payment.user?.email || ""}</small>
                                            </td>
                                            <td>{payment.method}</td>
                                            <td>₹{Number(payment.amount || 0).toFixed(2)}</td>
                                            <td>
                                                <span className={`admin-pill pill-${(payment.status || "pending").toLowerCase()}`}>
                                                    {payment.status}
                                                </span>
                                                {payment.failureReason && payment.status === "FAILED" && (
                                                    <div className="admin-failure-text">{payment.failureReason}</div>
                                                )}
                                            </td>
                                            <td>
                                                <small>
                                                    {payment.gatewayPaymentId || payment.gatewayOrderId || "—"}
                                                </small>
                                            </td>
                                            <td>
                                                <small>{new Date(payment.createdAt).toLocaleString()}</small>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}

export default Admin;
