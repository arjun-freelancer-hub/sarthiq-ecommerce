const express = require('express');
const {
  createProduct,
  getAllProducts,
  getFeaturedProducts,
  getSingleProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { isAuthenticated, isAdmin } = require('../middleware/auth');
const router = express.Router();

router.post('/product', isAuthenticated, isAdmin, createProduct);
router.get('/products', getAllProducts);
router.get('/products/featured', getFeaturedProducts);
router.get('/products/:id', getSingleProduct);
router.put('/products/:id', isAuthenticated, isAdmin, updateProduct);
router.delete('/products/:id', isAuthenticated, isAdmin, deleteProduct);

module.exports = router;