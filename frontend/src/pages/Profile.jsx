import { useState } from "react";
import { Link } from "react-router-dom";
import { USER_PROFILE } from "../constants/api";
import { useAuth } from "../context/authContext.jsx";

function Profile() {
    const { token, user, isAuthenticated, updateUser } = useAuth();

    const [name, setName] = useState(() => user?.name || "");
    const [phone, setPhone] = useState(() => user?.phone || "");
    const [address, setAddress] = useState(() => user?.address || "");
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    async function handleSave(event) {
        event.preventDefault();
        setMessage("");
        setError("");

        try {
            setSaving(true);
            const res = await fetch(USER_PROFILE, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    name: name.trim(),
                    phone: phone.trim(),
                    address: address.trim(),
                }),
            });

            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.message || "Failed to update profile");
            }

            updateUser(data.user);
            setMessage("Profile saved! Your default delivery details will prefill at checkout.");
        } catch (err) {
            setError(err.message || "Unable to update profile");
        } finally {
            setSaving(false);
        }
    }

    if (!isAuthenticated) {
        return (
            <section style={{ padding: "60px 5%", textAlign: "center", minHeight: "65vh" }}>
                <h1 style={{ marginBottom: "10px", color: "#171c32" }}>Login Required</h1>
                <p style={{ color: "#64748b", marginBottom: "20px" }}>
                    Sign in to view and manage your profile.
                </p>
                <Link
                    to="/login"
                    state={{ from: "/profile" }}
                    style={{
                        display: "inline-block",
                        padding: "12px 22px",
                        background: "#6254d9",
                        color: "white",
                        borderRadius: "8px",
                        fontWeight: "bold",
                    }}
                >
                    Go to Login
                </Link>
            </section>
        );
    }

    return (
        <section style={{ padding: "45px 5%", minHeight: "75vh", maxWidth: "620px", margin: "0 auto" }}>
            <h1 style={{ fontSize: "30px", marginBottom: "8px", color: "#171c32" }}>My Profile</h1>
            <p style={{ color: "#64748b", marginBottom: "24px" }}>
                Manage your account and default delivery information.
            </p>

            {message && (
                <div style={{ padding: "12px 16px", background: "#ecfdf5", color: "#065f46", border: "1px solid #a7f3d0", borderRadius: "10px", marginBottom: "18px", fontSize: "14px" }}>
                    {message}
                </div>
            )}
            {error && (
                <div style={{ padding: "12px 16px", background: "#fef2f2", color: "#b91c1c", border: "1px solid #fecaca", borderRadius: "10px", marginBottom: "18px", fontSize: "14px" }}>
                    {error}
                </div>
            )}

            <form
                onSubmit={handleSave}
                style={{
                    background: "white",
                    padding: "28px",
                    borderRadius: "14px",
                    border: "1px solid #edf0f5",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                }}
            >
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label style={{ fontSize: "13px", fontWeight: "bold", color: "#172033" }}>Email</label>
                    <input
                        type="email"
                        value={user?.email || ""}
                        disabled
                        style={{ padding: "12px 14px", border: "1px solid #dce1eb", borderRadius: "8px", background: "#f8fafc", color: "#64748b" }}
                    />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="profile-name" style={{ fontSize: "13px", fontWeight: "bold", color: "#172033" }}>Full Name</label>
                    <input
                        id="profile-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        style={{ padding: "12px 14px", border: "1px solid #dce1eb", borderRadius: "8px" }}
                    />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="profile-phone" style={{ fontSize: "13px", fontWeight: "bold", color: "#172033" }}>Phone Number</label>
                    <input
                        id="profile-phone"
                        type="tel"
                        placeholder="10-digit phone number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        style={{ padding: "12px 14px", border: "1px solid #dce1eb", borderRadius: "8px" }}
                    />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="profile-address" style={{ fontSize: "13px", fontWeight: "bold", color: "#172033" }}>Default Delivery Address</label>
                    <input
                        id="profile-address"
                        type="text"
                        placeholder="House no, street, locality"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        style={{ padding: "12px 14px", border: "1px solid #dce1eb", borderRadius: "8px" }}
                    />
                </div>

                <button
                    type="submit"
                    disabled={saving}
                    style={{
                        padding: "13px",
                        border: "none",
                        borderRadius: "8px",
                        background: "#6254d9",
                        color: "white",
                        fontWeight: "bold",
                        fontSize: "15px",
                    }}
                >
                    {saving ? "Saving..." : "Save Profile"}
                </button>
            </form>
        </section>
    );
}

export default Profile;
