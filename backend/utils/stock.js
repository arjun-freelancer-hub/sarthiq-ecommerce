const { Product } = require("../models/productModel");

async function reserveStock(orderItems) {
    const reserved = [];

    for (const item of orderItems) {
        const updated = await Product.findOneAndUpdate(
            { _id: item.product, stock: { $gte: item.quantity } },
            { $inc: { stock: -item.quantity } },
            { new: true }
        );

        if (!updated) {
            await Promise.all(
                reserved.map((entry) =>
                    Product.findByIdAndUpdate(entry.product, { $inc: { stock: entry.quantity } })
                )
            );
            const err = new Error(`${item.name || "Product"} is out of stock`);
            err.statusCode = 400;
            throw err;
        }

        reserved.push(item);
    }
}

async function releaseStock(orderItems) {
    await Promise.all(
        orderItems.map((item) =>
            Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } })
        )
    );
}

module.exports = { reserveStock, releaseStock };
