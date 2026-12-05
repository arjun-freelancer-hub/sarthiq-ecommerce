
import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import "../styles/products.css";
import { GET_ALL_PRODUCTS } from "../constants/api";
import { useCart } from "../context/context.jsx";

function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToCart } = useCart();
  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "All";
  const [sort, setSort] = useState("default");
  const [addedId, setAddedId] = useState("");

  function setSearch(value) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set("search", value);
    } else {
      next.delete("search");
    }
    setSearchParams(next, { replace: true });
  }

  function setCategory(value) {
    const next = new URLSearchParams(searchParams);
    if (value && value !== "All") {
      next.set("category", value);
    } else {
      next.delete("category");
    }
    setSearchParams(next, { replace: true });
  }

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(
          GET_ALL_PRODUCTS
        );

        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }

        const data = await response.json();

        const formattedProducts = data.map((product) => ({
          ...product,
          id: product._id,
        }));

        setProducts(formattedProducts);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  let filteredProducts = products.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || product.category === category;

    return matchesSearch && matchesCategory;
  });

  if (sort === "low") {
    filteredProducts.sort((a, b) => a.price - b.price);
  }

  if (sort === "high") {
    filteredProducts.sort((a, b) => b.price - a.price);
  }

  return (
    <section className="products-page">
      <div className="products-heading">
        <h1>Explore Products</h1>
        <p>Find your favourite products at the best prices.</p>
      </div>

      <div className="products-controls">
        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option value="All">All Categories</option>
          <option value="Electronics">Electronics</option>
          <option value="Stationery">Stationery</option>
          <option value="Accessories">Accessories</option>
          <option value="Lifestyle">Lifestyle</option>
        </select>

        <select value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="default">Sort By</option>
          <option value="low">Price: Low to High</option>
          <option value="high">Price: High to Low</option>
        </select>
      </div>

      <div className="products-grid">
        {loading ? (
          <p>Loading products...</p>
        ) : error ? (
          <p>{error}</p>
        ) : filteredProducts.length > 0 ? (
          filteredProducts.map((product) => (
            <div className="listing-card" key={product.id}>
              <div className="listing-icon">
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
                  "📦"
                )}
              </div>

              <p>{product.category}</p>

              <h3>{product.name}</h3>

              <strong>₹{product.price}</strong>

              <div className="listing-actions">
                <Link
                  to={`/products/${product.id}`}
                  className="view-details-button"
                >
                  View Details
                </Link>
                <button
                  type="button"
                  disabled={typeof product.stock === "number" && product.stock <= 0}
                  onClick={() => {
                    addToCart(product);
                    setAddedId(product.id);
                  }}
                >
                  {typeof product.stock === "number" && product.stock <= 0
                    ? "Out of Stock"
                    : addedId === product.id
                      ? "Added ✓"
                      : "Add to Cart"}
                </button>
              </div>
            </div>
          ))
        ) : (
          <p className="no-products">No products found.</p>
        )}
      </div>
    </section>
  );
}

export default Products;
