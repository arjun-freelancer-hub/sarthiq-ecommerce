
import React from 'react';
import { useParams } from 'react-router-dom';
import { RESET_PASSWORD } from '../constants/api';
function ResetPasswordPage() {
    const { token } = useParams();
console.log("Reset token:", token);
const [password, setPassword] = React.useState("");
const [confirmPassword, setConfirmPassword] = React.useState("");

const handleSubmit = async () => {
       
        try {
            // const response = await axios.post("/api/users/forgot-password", { email });
            const response = await fetch(
                            RESET_PASSWORD(token),
                            {
                                method: "POST",
                                headers: {
                                    "Content-Type": "application/json"
                                },
                                body: JSON.stringify({
                                    newPassword: password.trim(),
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
       <>
       <input type="password" placeholder="New Password"  onChange={(e)=>setPassword(e.target.value)}/>
       <input type="password" placeholder="Confirm New Password"onChange={(e)=>setConfirmPassword(e.target.value)} />
       <button onClick={handleSubmit}>Reset Password</button>
       </>
    );
}

export default ResetPasswordPage;