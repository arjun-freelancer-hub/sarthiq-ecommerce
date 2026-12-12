
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import "../styles/login.css";
import { LOGIN_USER } from "../constants/api";
import { useAuth } from "../context/authContext";

function Login() {

    const navigate = useNavigate();
    const location = useLocation();
    const { isAuthenticated, login } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const redirectPath = location.state?.from || "/";

    if (isAuthenticated) {
        return <Navigate to={redirectPath} replace />;
    }

    async function handleLogin(event) {
        event.preventDefault();
        setError("");

        try {
            setLoading(true);

            const response = await fetch(
                LOGIN_USER,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email: email.trim(),
                        password
                    })
                }
            );

            const data = await response.json();
            if (!response.ok) {
                throw new Error(
                    data.message || "Login failed"
                );
            }

            if (!data.token) {
                throw new Error("Token not received from server");
            }

            login(data.token, data.user);
            navigate(redirectPath, { replace: true });

        } catch (err) {
            setError(err.message || "Login failed");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="login-page">

            <div className="login-card">

                <div className="login-brand">
                    <Link to="/" className="login-logo">
                        Sarthiq
                    </Link>

                    <p>Welcome Back!</p>
                    <span>Login to continue shopping.</span>
                </div>

                <form onSubmit={handleLogin}>
                    {error && (
                        <p style={{ color: "#b91c1c", background: "#fef2f2", padding: "10px 12px", borderRadius: "8px", marginBottom: "14px", fontSize: "13px" }}>
                            {error}
                        </p>
                    )}

                    <div className="form-group">
                        <label>Email Address</label>

                        <input
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(event) =>
                                setEmail(event.target.value)
                            }
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Password</label>

                        <input
                            type="password"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(event) =>
                                setPassword(event.target.value)
                            }
                            required
                        />
                    </div>
                    <a href="/forgot-password" className="forgot-password-link">
                        Forgot Password?
                    </a>

                    <button
                        type="submit"
                        className="login-button"
                        disabled={loading}
                    >
                        {loading ? "Logging in..." : "Login to Account"}
                    </button>

                </form>

                <div className="login-footer">
                    <p>
                        Don't have an account?
                        {" "}
                        <Link to="/register">Create Account</Link>
                    </p>

                    <Link to="/">Back to Home</Link>
                </div>

            </div>

        </div>
    );
}

export default Login;
