const express = require('express');
const { createProduct, getAllProducts, getFeaturedProducts, getSingleProduct } = require('../controllers/productController');
const router = express.Router();

// const {
//   createProduct,
//   getProduct,
// } = require('../controllers/productController');

router.post('/product', createProduct);
router.get('/products', getAllProducts);
router.get('/products/featured', getFeaturedProducts);
router.get('/products/:id', getSingleProduct);

module.exports = router;