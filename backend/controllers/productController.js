const mongoose = require('mongoose');
const { Product } = require('../models/productModel');

// CREATE PRODUCT
exports.createProduct = async (req, res) => {
  try {
    const { name, category, offerPrice, price, image, description, featured, stock, user } = req.body;
    const product = await Product.create({
      name,
      category,
      offerPrice,
      price,
      image,
      description,
      featured,
      ...(stock !== undefined ? { stock } : {}),
      user: req.user?.id || user,
    });
    res.status(201).json({ message: 'Product created successfully', product });
  } catch (error) {
    res.status(400).json({ message: 'Error creating product', error: error.message });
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