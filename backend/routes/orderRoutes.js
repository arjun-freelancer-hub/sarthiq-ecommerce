const express = require("express");
const { isAuthenticated } = require("../middleware/auth");

const router = express.Router();
const { newOrder, getMyorders, getOrderById, cancelOrder } = require("../controllers/orderController");

router.route("/new").post(isAuthenticated, newOrder);
router.route('/mine').get(isAuthenticated, getMyorders)
router.route('/:id').get(isAuthenticated, getOrderById)
router.route("/:id/cancel").patch(isAuthenticated, cancelOrder)
module.exports = router;