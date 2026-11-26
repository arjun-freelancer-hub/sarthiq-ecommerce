
const Cart = require("../models/cartModel");

const addToCart = async (req, res) => {
  try {
    const { productId, quantity, iswishlisted } = req.body;

    const userId = req.user.id;
    console.log(productId, quantity, iswishlisted, userId)
    // Check Product ID and Quantity
    if (!productId || quantity === undefined || quantity === null || quantity === "") {
      return res.status(400).json({
        message: "Product ID and quantity are required",
      });
    }

    const productQuantity = Number(quantity);

    // Check Quantity
    if (!Number.isInteger(productQuantity) || productQuantity <= 0) {
      return res.status(400).json({
        message: "Quantity must be a positive integer",
      });
    }

    // Check whether Product already exists in User's Cart
    const cartItem = await Cart.findOne({
      userId
    }).populate("items.productId")
    console.log(cartItem)
    if (cartItem) {
      //product exists 
      const existingItem = cartItem.items.find(
        (item) => item.productId._id.toString() === productId
      );
      // product hai toh increase qty nhi toh product ko add kr do 

      if (existingItem) {
        if (iswishlisted) {
          existingItem.iswishlisted = true
        } else {

          existingItem.quantity += productQuantity;
        }

      } else {
        cartItem.items.push({
          productId,
          quantity: productQuantity,
          iswishlisted: Boolean(iswishlisted) || false
        })
      }

      console.log(existingItem, "existingitem before save")
      await cartItem.save();

      return res.status(200).json({
        message: "Item added to cart successfully",
        cartItem: cartItem
      })
    } else {


      const newCart = await Cart.create({
        userId,
        items: [
          {
            productId,
            quantity: productQuantity,
            iswishlisted: Boolean(iswishlisted) || false,
          },
        ],
      })

      return res.status(200).json({
        message: "Item added to cart successfully",
        cartItem: newCart
      });
    }
  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};

const listCartOrWishlist = async (req, res) => {
  try {
    console.log(req.query)
    const { isWishlisted } = req.query;
    console.log(isWishlisted, 'is', typeof isWishlisted)
    const userId = req.user.id;
    console.log(userId)
    const query = isWishlisted === "true" ? { iswishlisted: true } : { iswishlisted: false }
    console.log({ userId, ...query })
    const cart = await Cart.findOne({ userId }, { items: { $elemMatch: query } }).populate("items.productId");
    res.status(200).json({
      message: `${isWishlisted ? "Wishlist" : "Cart"} Fetched Successfully`,
      cart,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
}

const deleteCartItem = async (req, res) => {
  try {
    const { itemId } = req.params
    const userId = req.user.id
    const cart = await Cart.findOneAndUpdate(
      { userId },
      { $pull: { items: { productId: itemId } } },
      { new: true }
    ).populate("items.productId");
    res.status(200).json({
      message: "Item deleted successfully",
      cart,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
}
module.exports = { addToCart, listCartOrWishlist, deleteCartItem };
