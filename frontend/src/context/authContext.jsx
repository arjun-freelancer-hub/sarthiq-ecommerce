import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { USER_PROFILE } from "../constants/api";

const AuthContext = createContext();

function getStoredUser() {
    try {
        const raw = localStorage.getItem("user");
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function AuthProvider({ children }) {
    const [token, setToken] = useState(() => localStorage.getItem("token") || "");
    const [user, setUser] = useState(getStoredUser);
    const [authLoading, setAuthLoading] = useState(() => Boolean(localStorage.getItem("token")));

    const logout = useCallback(() => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setToken("");
        setUser(null);
        window.dispatchEvent(new Event("auth-logout"));
        window.dispatchEvent(new Event("auth-changed"));
    }, []);

    const login = useCallback((newToken, userData) => {
        localStorage.setItem("token", newToken);
        if (userData) {
            localStorage.setItem("user", JSON.stringify(userData));
            setUser(userData);
        }
        setToken(newToken);
        window.dispatchEvent(new Event("auth-changed"));
    }, []);

    const updateUser = useCallback((userData) => {
        if (userData) {
            localStorage.setItem("user", JSON.stringify(userData));
            setUser(userData);
        }
    }, []);

    useEffect(() => {
        if (!token) {
            return;
        }

        let cancelled = false;
        fetch(USER_PROFILE, {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        })
            .then(async (res) => {
                if (res.status === 401) {
                    if (!cancelled) {
                        logout();
                    }
                    return;
                }
                const data = await res.json();
                if (!cancelled && res.ok && data.user) {
                    localStorage.setItem("user", JSON.stringify(data.user));
                    setUser(data.user);
                }
            })
            .catch(() => {
                // Keep cached session if backend is temporarily unreachable
            })
            .finally(() => {
                if (!cancelled) {
                    setAuthLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [token, logout]);

    return (
        <AuthContext.Provider
            value={{
                token,
                user,
                isAuthenticated: Boolean(token),
                authLoading,
                login,
                logout,
                updateUser,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
    return useContext(AuthContext);
};
