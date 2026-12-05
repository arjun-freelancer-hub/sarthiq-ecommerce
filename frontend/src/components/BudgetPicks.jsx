
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/budget-picks.css";
import { GET_ALL_PRODUCTS } from "../constants/api";

function BudgetPicks() {

    const [selectedBudget, setSelectedBudget] = useState(500);
    const [products, setProducts] = useState([]);

    useEffect(() => {
        fetch(GET_ALL_PRODUCTS)
            .then((res) => (res.ok ? res.json() : []))
            .then((data) => {
                if (Array.isArray(data)) {
                    setProducts(data);
                }
            })
            .catch(() => {});
    }, []);

    const filteredProducts = products
        .filter((product) => Number(product.price) <= selectedBudget)
        .slice(0, 4);

    return (
        <section className="budget-section">

            <h2>Smart Budget Picks</h2>

            <p>Find the best products within your budget.</p>

            <div className="budget-options">
                {[500, 1000, 2000].map((budget) => (
                    <button
                        key={budget}
                        type="button"
                        onClick={() => setSelectedBudget(budget)}
                        style={
                            selectedBudget === budget
                                ? { backgroundColor: "#6254d9", color: "#ffffff", borderColor: "#6254d9" }
                                : undefined
                        }
                    >
                        Under ₹{budget.toLocaleString("en-IN")}
                    </button>
                ))}
            </div>

            <div className="budget-product-grid">

                {filteredProducts.length > 0 ? (
                    filteredProducts.map((product) => (
                        <Link
                            to={`/products/${product._id}`}
                            className="budget-product-card"
                            key={product._id}
                        >
                            <span>
                                {product.image?.startsWith("http") ? (
                                    <img
                                        src={product.image}
                                        alt={product.name}
                                        style={{ width: "64px", height: "64px", objectFit: "contain" }}
                                    />
                                ) : (
                                    "📦"
                                )}
                            </span>
                            <h3>{product.name}</h3>
                            <strong>₹{product.price}</strong>
                        </Link>
                    ))
                ) : (
                    <p style={{ color: "#64748b", gridColumn: "1 / -1" }}>
                        No products found under ₹{selectedBudget.toLocaleString("en-IN")}.{" "}
                        <Link to="/products" style={{ color: "#6254d9", fontWeight: "bold" }}>
                            View all products
                        </Link>
                    </p>
                )}

            </div>

        </section>
    );
}

export default BudgetPicks;
