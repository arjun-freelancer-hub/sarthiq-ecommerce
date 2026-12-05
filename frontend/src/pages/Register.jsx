
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import "../styles/register.css";
import { REGISTER_USER } from "../constants/api";
import { useAuth } from "../context/authContext";

function Register() {

    const navigate = useNavigate();
    const location = useLocation();
    const { isAuthenticated, login } = useAuth();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [terms, setTerms] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const redirectPath = location.state?.from || "/";

    if (isAuthenticated) {
        return <Navigate to={redirectPath} replace />;
    }

    async function handleRegister(event) {
        event.preventDefault();
        setError("");

        if (password !== confirmPassword) {
            setError("Passwords do not match!");
            return;
        }

        if (!terms) {
            setError("Please accept Terms & Conditions.");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(
                REGISTER_USER,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name: name.trim(),
                        email: email.trim(),
                        password,
                        phone: phone.trim()
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Registration failed"
                );
            }

            if (data.token) {
                login(data.token, data.user);
                navigate(redirectPath, { replace: true });
            } else {
                navigate("/login", { state: { from: redirectPath } });
            }

        } catch (err) {
            setError(err.message || "Registration failed");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="register-page">

            <div className="register-card">

                <div className="register-heading">
                    <Link to="/" className="register-logo">
                        Sarthiq
                    </Link>

                    <h1>Create Account</h1>

                    <p>Join Sarthiq and start shopping smarter.</p>
                </div>

                <form onSubmit={handleRegister}>
                    {error && (
                        <p style={{ color: "#b91c1c", background: "#fef2f2", padding: "10px 12px", borderRadius: "8px", marginBottom: "14px", fontSize: "13px" }}>
                            {error}
                        </p>
                    )}

                    <div className="register-form-group">
                        <label>Full Name</label>

                        <input
                            type="text"
                            placeholder="Enter your full name"
                            value={name}
                            onChange={(event) =>
                                setName(event.target.value)
                            }
                            required
                        />
                    </div>

                    <div className="register-form-group">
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

                    <div className="register-form-group">
                        <label>Mobile Number</label>

                        <input
                            type="tel"
                            placeholder="Enter 10-digit mobile number"
                            value={phone}
                            onChange={(event) =>
                                setPhone(event.target.value)
                            }
                            pattern="[0-9]{10}"
                            required
                        />
                    </div>

                    <div className="register-form-group">
                        <label>Password</label>

                        <input
                            type="password"
                            placeholder="Create a password"
                            value={password}
                            onChange={(event) =>
                                setPassword(event.target.value)
                            }
                            minLength="6"
                            required
                        />
                    </div>

                    <div className="register-form-group">
                        <label>Confirm Password</label>

                        <input
                            type="password"
                            placeholder="Confirm your password"
                            value={confirmPassword}
                            onChange={(event) =>
                                setConfirmPassword(event.target.value)
                            }
                            required
                        />
                    </div>

                    <label className="terms-label">
                        <input
                            type="checkbox"
                            checked={terms}
                            onChange={(event) =>
                                setTerms(event.target.checked)
                            }
                        />

                        <span>
                            I agree to the Terms & Conditions.
                        </span>
                    </label>

                    <button
                        type="submit"
                        className="register-button"
                        disabled={loading}
                    >
                        {loading ? "Creating Account..." : "Create Account"}
                    </button>

                </form>

                <div className="register-footer">
                    <p>
                        Already have an account?
                        {" "}
                        <Link to="/login">Login</Link>
                    </p>

                    <Link to="/">Back to Home</Link>
                </div>

            </div>

        </div>
    );
}

export default Register;
