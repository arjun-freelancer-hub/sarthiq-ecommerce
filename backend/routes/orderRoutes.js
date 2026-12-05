const express = require("express");
const { isAuthenticated, isAdmin } = require("../middleware/auth");

const router = express.Router();
const {
    newOrder,
    getMyorders,
    getOrderById,
    cancelOrder,
    getAllOrdersAdmin,
    updateOrderStatusAdmin,
} = require("../controllers/orderController");

router.route("/new").post(isAuthenticated, newOrder);
router.route('/mine').get(isAuthenticated, getMyorders);
router.route('/admin/all').get(isAuthenticated, isAdmin, getAllOrdersAdmin);
router.route('/admin/:id/status').patch(isAuthenticated, isAdmin, updateOrderStatusAdmin);
router.route('/:id').get(isAuthenticated, getOrderById);
router.route("/:id/cancel").patch(isAuthenticated, cancelOrder);
module.exports = router;