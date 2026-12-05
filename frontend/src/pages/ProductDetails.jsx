
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useCart } from "../context/context.jsx";
import "../styles/product-details.css";
import { SINGLE_PRODUCT } from "../constants/api.js";

function ProductDetails() {
  const { id } = useParams();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const response = await fetch(
          SINGLE_PRODUCT(id)
        );

        if (!response.ok) {
          throw new Error("Product not found");
        }

        const data = await response.json();

        setProduct({
          ...data,
          id: data._id,
        });

      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  if (loading) {
    return <h2>Loading product...</h2>;
  }

  if (error || !product) {
    return <h2>Product not found.</h2>;
  }

  return (
    <section className="product-details-page">
      <div className="details-image">
        {product.image?.startsWith("http") ? (
          <img
            src={product.image}
            alt={product.name}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
            }}
          />
        ) : (
          <span>📦</span>
        )}
      </div>

      <div className="details-content">
        <p className="details-category">{product.category}</p>

        <h1>{product.name}</h1>

        <h2>₹{product.price}</h2>

        <p className="details-description">
          {product.description}
        </p>

        <p className="stock-status">
          {typeof product.stock === "number"
            ? product.stock > 0
              ? `In Stock (${product.stock} available)`
              : "Out of Stock"
            : "In Stock"}
        </p>

        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <button
            type="button"
            disabled={typeof product.stock === "number" && product.stock <= 0}
            onClick={() => {
              addToCart(product);
              setAdded(true);
            }}
          >
            {typeof product.stock === "number" && product.stock <= 0
              ? "Out of Stock"
              : added
                ? "Added to Cart ✓"
                : "Add to Cart"}
          </button>

          {added && (
            <Link
              to="/cart"
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "12px 20px",
                borderRadius: "8px",
                border: "1px solid #6254d9",
                color: "#6254d9",
                fontWeight: "bold",
              }}
            >
              Go to Cart
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

export default ProductDetails;
