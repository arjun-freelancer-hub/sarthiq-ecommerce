
import { BrowserRouter, Link, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import HeroSection from "./components/HeroSection";
import CategorySection from "./components/CategorySection";
import FeaturedProducts from "./components/FeaturedProducts";
import BudgetPicks from "./components/BudgetPicks";
import OffersSection from "./components/OffersSection";
import Footer from "./components/Footer";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";
import ResetPasswordPage from "./pages/ResetPassword";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";

function Home() {
    return (
        <>
           

            <main>
                <HeroSection />
                <CategorySection />
                <FeaturedProducts />
                <BudgetPicks />
                <OffersSection />
                
            </main>
        </>
    );
}

function CategoriesPage() {
    return (
        <main>
            <CategorySection />
            <Products />
        </main>
    );
}

function ContactPage() {
    return (
        <section style={{ padding: "55px 5%", minHeight: "65vh", maxWidth: "720px", margin: "0 auto" }}>
            <h1 style={{ fontSize: "30px", marginBottom: "12px", color: "#171c32" }}>Customer Support</h1>
            <p style={{ color: "#64748b", marginBottom: "24px" }}>
                Need help with an order, payment, or delivery? Reach out to our support team or manage your orders directly.
            </p>
            <div style={{ background: "white", padding: "24px", borderRadius: "12px", border: "1px solid #edf0f5", display: "flex", flexDirection: "column", gap: "12px" }}>
                <p><strong>Email:</strong> support@sarthiq.com</p>
                <p><strong>Support Hours:</strong> Monday – Saturday, 9:00 AM – 7:00 PM IST</p>
                <Link to="/orders" style={{ color: "#6254d9", fontWeight: "bold", marginTop: "6px" }}>
                    View My Orders →
                </Link>
            </div>
        </section>
    );
}

function NotFoundPage() {
    return (
        <section style={{ padding: "70px 5%", textAlign: "center", minHeight: "65vh" }}>
            <h1 style={{ fontSize: "34px", color: "#171c32", marginBottom: "10px" }}>Page Not Found</h1>
            <p style={{ color: "#64748b", marginBottom: "22px" }}>
                The page you are looking for does not exist.
            </p>
            <Link
                to="/"
                style={{
                    display: "inline-block",
                    padding: "12px 22px",
                    background: "#6254d9",
                    color: "white",
                    borderRadius: "8px",
                    fontWeight: "bold",
                }}
            >
                Back to Home
            </Link>
        </section>
    );
}

function App() {
    return (
        <BrowserRouter>
        <Navbar />
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/products" element={<Products />} />
                <Route path="/products/:id" element={<ProductDetails />} />
                <Route path="/categories" element={<CategoriesPage />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/orders" element={<Orders />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
                <Route path="*" element={<NotFoundPage />} />
            </Routes>
        <Footer />
        </BrowserRouter>
    );
}

export default App;
