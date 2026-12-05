
const mongoose = require("mongoose");
const Cart = require("../models/cartModel");
const { Product } = require("../models/productModel");

function getItemProductId(item) {
  if (!item?.productId) return null;
  return item.productId._id ? item.productId._id.toString() : item.productId.toString();
}

const addToCart = async (req, res) => {
  try {
    const { productId, quantity, iswishlisted } = req.body || {};
    const userId = req.user.id;

    if (!productId || quantity === undefined || quantity === null || quantity === "") {
      return res.status(400).json({
        success: false,
        message: "Product ID and quantity are required",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Product ID",
      });
    }

    const productQuantity = Number(quantity);
    if (!Number.isInteger(productQuantity) || productQuantity <= 0) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a positive integer",
      });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    let cartItem = await Cart.findOne({ userId });

    if (cartItem) {
      const existingItem = cartItem.items.find(
        (item) => getItemProductId(item) === productId
      );

      if (existingItem) {
        if (iswishlisted) {
          existingItem.iswishlisted = true;
        } else {
          existingItem.quantity += productQuantity;
        }
      } else {
        cartItem.items.push({
          productId,
          quantity: productQuantity,
          iswishlisted: Boolean(iswishlisted),
        });
      }

      await cartItem.save();
    } else {
      cartItem = await Cart.create({
        userId,
        items: [
          {
            productId,
            quantity: productQuantity,
            iswishlisted: Boolean(iswishlisted),
          },
        ],
      });
    }

    const populatedCart = await Cart.findById(cartItem._id).populate("items.productId");

    return res.status(200).json({
      success: true,
      message: "Item added to cart successfully",
      cartItem: populatedCart,
      cart: populatedCart,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const listCartOrWishlist = async (req, res) => {
  try {
    const { isWishlisted } = req.query;
    const wantWishlist = isWishlisted === "true";
    const userId = req.user.id;

    const cart = await Cart.findOne({ userId }).populate("items.productId");
    const filteredItems = cart
      ? cart.items.filter(
          (item) => item.productId && Boolean(item.iswishlisted) === wantWishlist
        )
      : [];

    res.status(200).json({
      success: true,
      message: `${wantWishlist ? "Wishlist" : "Cart"} Fetched Successfully`,
      cart: cart ? { ...cart.toObject(), items: filteredItems } : { userId, items: [] },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const updateCartItemQuantity = async (req, res) => {
  try {
    const { itemId } = req.params;
    const { quantity } = req.body || {};
    const userId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Product ID",
      });
    }

    const parsedQuantity = Number(quantity);
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 0) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a non-negative integer",
      });
    }

    if (parsedQuantity === 0) {
      const cart = await Cart.findOneAndUpdate(
        { userId },
        { $pull: { items: { productId: itemId } } },
        { new: true }
      ).populate("items.productId");

      return res.status(200).json({
        success: true,
        message: "Item removed from cart",
        cart,
      });
    }

    const cart = await Cart.findOne({ userId });
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    const item = cart.items.find((entry) => getItemProductId(entry) === itemId);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found in cart",
      });
    }

    item.quantity = parsedQuantity;
    await cart.save();

    const populatedCart = await Cart.findById(cart._id).populate("items.productId");
    res.status(200).json({
      success: true,
      message: "Cart updated successfully",
      cart: populatedCart,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const deleteCartItem = async (req, res) => {
  try {
    const { itemId } = req.params;
    const userId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Product ID",
      });
    }

    const cart = await Cart.findOneAndUpdate(
      { userId },
      { $pull: { items: { productId: itemId } } },
      { new: true }
    ).populate("items.productId");

    res.status(200).json({
      success: true,
      message: "Item deleted successfully",
      cart,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const clearCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const cart = await Cart.findOneAndUpdate(
      { userId },
      { $pull: { items: { iswishlisted: false } } },
      { new: true }
    ).populate("items.productId");

    res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
      cart: cart || { userId, items: [] },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

module.exports = {
  addToCart,
  listCartOrWishlist,
  updateCartItemQuantity,
  deleteCartItem,
  clearCart,
};
