const express = require("express");
const router = express.Router();

const cart = require("../models/cartModel");
const { addToCart, listCartOrWishlist, deleteCartItem } = require("../controllers/cartController");
const { isAuthenticated } = require("../middleware/auth");

// Add to Cart API
router.post("/add", isAuthenticated, addToCart);
router.route('/details').get(isAuthenticated, listCartOrWishlist)

router.route('/:itemId').delete(isAuthenticated, deleteCartItem)

module.exports = router;