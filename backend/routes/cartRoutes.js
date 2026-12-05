const express = require("express");
const router = express.Router();

const {
  addToCart,
  listCartOrWishlist,
  updateCartItemQuantity,
  deleteCartItem,
  clearCart,
} = require("../controllers/cartController");
const { isAuthenticated } = require("../middleware/auth");

// Add to Cart API
router.post("/add", isAuthenticated, addToCart);
router.route('/details').get(isAuthenticated, listCartOrWishlist);
router.route('/clear').delete(isAuthenticated, clearCart);
router.route('/:itemId').patch(isAuthenticated, updateCartItemQuantity);
router.route('/:itemId').delete(isAuthenticated, deleteCartItem);

module.exports = router;