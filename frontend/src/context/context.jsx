import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
    ADD_TO_CART,
    CLEAR_CART,
    DELETE_CART_ITEM,
    GET_CART,
    UPDATE_CART_ITEM,
} from "../constants/api";
import { useAuth } from "./authContext";

const CartContext = createContext();
const CART_STORAGE_KEY = "sarthiq_cart_items";
const MONGO_ID_REGEX = /^[a-f\d]{24}$/i;

function loadStoredCart() {
    try {
        const raw = localStorage.getItem(CART_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function mapServerCartItems(cart) {
    if (!cart?.items) return [];
    return cart.items
        .filter((item) => item.productId && !item.iswishlisted)
        .map((item) => ({
            ...item.productId,
            id: item.productId._id,
            quantity: item.quantity,
        }));
}

export function CartProvider({ children }) {
    const { token } = useAuth();
    const [cartItems, setCartItems] = useState(loadStoredCart);
    const prevTokenRef = useRef(token);

    useEffect(() => {
        try {
            localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
        } catch {
            // ignore storage errors
        }
    }, [cartItems]);

    useEffect(() => {
        const handleLogoutCleanup = () => {
            setCartItems([]);
            localStorage.removeItem(CART_STORAGE_KEY);
        };
        window.addEventListener("auth-logout", handleLogoutCleanup);
        return () => window.removeEventListener("auth-logout", handleLogoutCleanup);
    }, []);

    // Sync guest cart with backend cart when user logs in
    useEffect(() => {
        const prevToken = prevTokenRef.current;
        prevTokenRef.current = token;

        if (!token) return;

        let cancelled = false;

        async function syncCartWithServer() {
            try {
                const localItems = loadStoredCart().filter((item) =>
                    MONGO_ID_REGEX.test(String(item.id || item._id || ""))
                );

                // Merge guest items into server cart on fresh login transition
                if (!prevToken && localItems.length > 0) {
                    await Promise.all(
                        localItems.map((item) =>
                            fetch(ADD_TO_CART, {
                                method: "POST",
                                headers: {
                                    "Content-Type": "application/json",
                                    Authorization: `Bearer ${token}`,
                                },
                                body: JSON.stringify({
                                    productId: item.id || item._id,
                                    quantity: item.quantity || 1,
                                }),
                            })
                        )
                    );
                }

                const res = await fetch(`${GET_CART}?isWishlisted=false`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                if (!res.ok) return;
                const data = await res.json();
                if (!cancelled && data.cart) {
                    setCartItems(mapServerCartItems(data.cart));
                }
            } catch {
                // Keep local state if server sync fails
            }
        }

        syncCartWithServer();

        return () => {
            cancelled = true;
        };
    }, [token]);

    const addToCart = useCallback((product, quantity = 1) => {
        const productId = product.id || product._id;
        setCartItems((previousItems) => {
            const existingProduct = previousItems.find(
                (item) => (item.id || item._id) === productId
            );

            if (existingProduct) {
                return previousItems.map((item) =>
                    (item.id || item._id) === productId
                        ? { ...item, id: productId, quantity: item.quantity + quantity }
                        : item
                );
            }

            return [
                ...previousItems,
                { ...product, id: productId, quantity }
            ];
        });

        if (token && MONGO_ID_REGEX.test(String(productId || ""))) {
            fetch(ADD_TO_CART, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ productId, quantity }),
            }).catch(() => {});
        }
    }, [token]);

    const removeFromCart = useCallback((productId) => {
        setCartItems((previousItems) =>
            previousItems.filter((item) => (item.id || item._id) !== productId)
        );

        if (token && MONGO_ID_REGEX.test(String(productId || ""))) {
            fetch(DELETE_CART_ITEM(productId), {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            }).catch(() => {});
        }
    }, [token]);

    const updateQuantity = useCallback((productId, quantity) => {
        if (quantity < 1) return;

        setCartItems((previousItems) =>
            previousItems.map((item) =>
                (item.id || item._id) === productId
                    ? { ...item, quantity }
                    : item
            )
        );

        if (token && MONGO_ID_REGEX.test(String(productId || ""))) {
            fetch(UPDATE_CART_ITEM(productId), {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ quantity }),
            }).catch(() => {});
        }
    }, [token]);

    const clearCart = useCallback(() => {
        setCartItems([]);
        localStorage.removeItem(CART_STORAGE_KEY);

        if (token) {
            fetch(CLEAR_CART, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            }).catch(() => {});
        }
    }, [token]);

    const cartCount = cartItems.reduce(
        (total, item) => total + item.quantity,
        0
    );

    const cartTotal = cartItems.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );

    return (
        <CartContext.Provider
            value={{
                cartItems,
                addToCart,
                removeFromCart,
                updateQuantity,
                clearCart,
                cartCount,
                cartTotal
            }}
        >
            {children}
        </CartContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => {
    return useContext(CartContext);
};
