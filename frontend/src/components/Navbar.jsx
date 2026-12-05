
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/authContext.jsx";
import { useCart } from "../context/context.jsx";
import "../styles/navbar.css";

function Navbar() {
    const navigate = useNavigate();
    const { isAuthenticated, user, logout } = useAuth();
    const { cartCount } = useCart();
    const [searchTerm, setSearchTerm] = useState("");

    function handleSearch(event) {
        event.preventDefault();
        const trimmed = searchTerm.trim();
        if (trimmed) {
            navigate(`/products?search=${encodeURIComponent(trimmed)}`);
        } else {
            navigate("/products");
        }
    }

    function handleLogout() {
        logout();
        navigate("/login");
    }

    const firstName = user?.name ? user.name.split(" ")[0] : "";

    return (
        <header className="navbar">

            <Link to="/" className="navbar-logo">
                <span className="logo-icon">S</span>

                <span className="logo-text">
                    <strong>Sarthiq</strong>
                    <small>by Sarthak Raj</small>
                </span>
            </Link>

            <form
                className="navbar-search"
                onSubmit={handleSearch}
            >
                <input
                    type="text"
                    placeholder="Search products..."
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                />
                <button type="submit">Search</button>
            </form>

            <nav className="navbar-links">
                <Link to="/">Home</Link>
                <Link to="/products">Products</Link>
                <Link to="/categories">Categories</Link>
                <Link to="/orders">My Orders</Link>
                {user?.role === "admin" && <Link to="/admin">Admin</Link>}
            </nav>

            <div className="navbar-actions">
                {isAuthenticated ? (
                    <>
                        {firstName && (
                            <Link
                                to="/profile"
                                style={{ color: "#c7d2fe", fontSize: "13px", fontWeight: 600 }}
                            >
                                Hi, {firstName}
                            </Link>
                        )}
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="login-link"
                            style={{ background: "none", border: "none", cursor: "pointer" }}
                        >
                            Logout
                        </button>
                    </>
                ) : (
                    <Link to="/login" className="login-link">
                        Login
                    </Link>
                )}

                <Link to="/cart" className="cart-link">
                    <span>🛒</span>
                    <span>Cart</span>
                    <span className="cart-count">{cartCount}</span>
                </Link>
            </div>

        </header>
    );
}

export default Navbar;
