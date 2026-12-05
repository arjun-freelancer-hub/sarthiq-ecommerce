const mongoose = require('mongoose');
const { Product } = require('../models/productModel');

// CREATE PRODUCT (Admin)
exports.createProduct = async (req, res) => {
  try {
    const { name, category, offerPrice, price, image, description, featured, stock, user } = req.body || {};

    if (!name || !category || offerPrice === undefined || price === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Name, category, price, and offerPrice are required',
      });
    }

    const product = await Product.create({
      name: String(name).trim(),
      category: String(category).trim(),
      offerPrice: Number(offerPrice),
      price: Number(price),
      image: image || '',
      description: description || '',
      featured: Boolean(featured),
      stock: stock !== undefined ? Number(stock) : 0,
      user: req.user?.id || user,
    });
    res.status(201).json({ success: true, message: 'Product created successfully', product });
  } catch (error) {
    res.status(400).json({ success: false, message: 'Error creating product', error: error.message });
  }
}

// UPDATE PRODUCT (Admin)
exports.updateProduct = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }

    const allowedFields = ['name', 'category', 'offerPrice', 'price', 'image', 'description', 'featured', 'stock'];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body?.[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.status(200).json({ success: true, message: 'Product updated successfully', product });
  } catch (error) {
    res.status(400).json({ success: false, message: 'Error updating product', error: error.message });
  }
}

// DELETE PRODUCT (Admin)
exports.deleteProduct = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }

    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.status(200).json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting product', error: error.message });
  }
}

// GET ALL PRODUCTS
exports.getAllProducts = async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });

    res.status(200).json(products);
  } catch (error) {
    res.status(400).json({ message: 'Error fetching products', error });
  }
}


// GET ALL FEATURED PRODUCTS
exports.getFeaturedProducts = async (req, res) => {
  try {
    const products = await Product.find({ featured: true }).sort({ createdAt: -1 });

    res.status(200).json(products);
  } catch (error) {
    res.status(400).json({ message: 'Error fetching products', error });
  }
}

// GET SINGLE PRODUCT
exports.getSingleProduct = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.status(200).json(product);
  } catch (error) {
    res.status(400).json({ message: 'Error fetching product', error: error.message });
  }
}