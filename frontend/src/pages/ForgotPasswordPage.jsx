import { useState } from "react";
import { FORGOT_PASSWORD } from "../constants/api";

const ForgotPasswordPage = () => {
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // const response = await axios.post("/api/users/forgot-password", { email });
            const response = await fetch(
                            FORGOT_PASSWORD,
                            {
                                method: "POST",
                                headers: {
                                    "Content-Type": "application/json"
                                },
                                body: JSON.stringify({
                                    email: email.trim()
                                })
                            }
                        );
                        const data = await response.json();
                        
            setMessage(data.message);
            setError("");
        }
        catch (err) {
            setError(err.response?.data?.message || "An error occurred");
            setMessage("");
        }
    };

    return (
        <div className="forgot-password-page">
            <h2>Forgot Password</h2>
            {message && <p className="success-message">{message}</p>}
            {error && <p className="error-message">{error}</p>}
            <form onSubmit={handleSubmit}>
                <div>
                    <label>Email:</label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>
                <button type="submit">Send Reset Link</button>
            </form>
        </div>
    );
};

export default ForgotPasswordPage;