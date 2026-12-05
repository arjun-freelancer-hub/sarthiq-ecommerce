const express = require('express');
const { createProduct, getAllProducts, getFeaturedProducts, getSingleProduct } = require('../controllers/productController');
const { isAuthenticated, isAdmin } = require('../middleware/auth');
const router = express.Router();

router.post('/product', isAuthenticated, isAdmin, createProduct);
router.get('/products', getAllProducts);
router.get('/products/featured', getFeaturedProducts);
router.get('/products/:id', getSingleProduct);

module.exports = router;