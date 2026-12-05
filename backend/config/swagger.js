const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "Sarthiq E-Commerce API",
    version: "1.0.0",
    description:
      "REST API documentation for Sarthiq E-Commerce (authentication, products, cart, orders, and Razorpay payments).",
  },
  servers: [
    {
      url: "http://localhost:8000",
      description: "Local development server",
    },
  ],
  tags: [
    { name: "Health", description: "Server health check" },
    { name: "Users", description: "Authentication and user profile" },
    { name: "Products", description: "Product catalog and admin creation" },
    { name: "Cart", description: "Shopping cart and wishlist" },
    { name: "Orders", description: "Order placement, history, and cancellation" },
    { name: "Payments", description: "Razorpay checkout, verification, and payment history" },
    { name: "Admin", description: "Admin product, delivery, and payment management" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      ErrorResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: { type: "string", example: "Error description" },
        },
      },
      ShippingInfo: {
        type: "object",
        required: ["address", "city", "state", "country", "pinCode", "phoneNo"],
        properties: {
          address: { type: "string", example: "Bazar Samiti" },
          city: { type: "string", example: "Patna" },
          state: { type: "string", example: "Bihar" },
          country: { type: "string", example: "India" },
          pinCode: { type: "string", example: "800006" },
          phoneNo: { type: "string", example: "9876543210" },
        },
      },
      OrderItemInput: {
        type: "object",
        required: ["product", "quantity"],
        properties: {
          product: { type: "string", example: "6ae8a9b176c3399d15c4f378" },
          quantity: { type: "integer", minimum: 1, example: 2 },
        },
      },
    },
  },
  paths: {
    "/": {
      get: {
        tags: ["Health"],
        summary: "Health check",
        responses: {
          200: { description: "Backend is running successfully" },
        },
      },
    },
    "/api/users/register": {
      post: {
        tags: ["Users"],
        summary: "Register a new user",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "password"],
                properties: {
                  name: { type: "string", example: "Sarthak Raj" },
                  email: { type: "string", format: "email", example: "user@example.com" },
                  password: { type: "string", minLength: 6, example: "secret123" },
                  phone: { type: "string", example: "9876543210" },
                  address: { type: "string", example: "Patna, Bihar" },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "User registered successfully with JWT token" },
          400: { description: "Validation error or user already exists" },
        },
      },
    },
    "/api/users/login": {
      post: {
        tags: ["Users"],
        summary: "Login user",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", format: "email", example: "user@example.com" },
                  password: { type: "string", example: "secret123" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Logged in successfully with JWT token" },
          400: { description: "Invalid credentials" },
        },
      },
    },
    "/api/users/me": {
      get: {
        tags: ["Users"],
        summary: "Get current logged-in user profile",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Current user profile" },
          401: { description: "Unauthorized" },
        },
      },
      put: {
        tags: ["Users"],
        summary: "Update current logged-in user profile",
        security: [{ bearerAuth: [] }],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  phone: { type: "string" },
                  address: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Profile updated successfully" },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/products": {
      get: {
        tags: ["Products"],
        summary: "Get all products",
        responses: { 200: { description: "List of products" } },
      },
    },
    "/api/products/featured": {
      get: {
        tags: ["Products"],
        summary: "Get featured products",
        responses: { 200: { description: "List of featured products" } },
      },
    },
    "/api/products/{id}": {
      get: {
        tags: ["Products"],
        summary: "Get single product by ID",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: {
          200: { description: "Product details" },
          400: { description: "Invalid product ID" },
          404: { description: "Product not found" },
        },
      },
      put: {
        tags: ["Admin"],
        summary: "Update a product (Admin only)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
        ],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  category: { type: "string" },
                  price: { type: "number" },
                  offerPrice: { type: "number" },
                  stock: { type: "integer" },
                  image: { type: "string" },
                  description: { type: "string" },
                  featured: { type: "boolean" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Product updated" },
          403: { description: "Admin access required" },
          404: { description: "Product not found" },
        },
      },
      delete: {
        tags: ["Admin"],
        summary: "Delete a product (Admin only)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: {
          200: { description: "Product deleted" },
          403: { description: "Admin access required" },
          404: { description: "Product not found" },
        },
      },
    },
    "/api/product": {
      post: {
        tags: ["Products"],
        summary: "Create a product (Admin only)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "category", "offerPrice", "price"],
                properties: {
                  name: { type: "string" },
                  category: { type: "string" },
                  offerPrice: { type: "number" },
                  price: { type: "number" },
                  stock: { type: "integer", default: 0 },
                  image: { type: "string" },
                  description: { type: "string" },
                  featured: { type: "boolean" },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Product created successfully" },
          401: { description: "Unauthorized" },
          403: { description: "Admin access required" },
        },
      },
    },
    "/api/cart/add": {
      post: {
        tags: ["Cart"],
        summary: "Add item to cart or wishlist",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["productId", "quantity"],
                properties: {
                  productId: { type: "string" },
                  quantity: { type: "integer", minimum: 1 },
                  iswishlisted: { type: "boolean", default: false },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Item added to cart" },
          400: { description: "Invalid input" },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/cart/details": {
      get: {
        tags: ["Cart"],
        summary: "List user cart or wishlist items",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "isWishlisted",
            in: "query",
            schema: { type: "string", enum: ["true", "false"], default: "false" },
          },
        ],
        responses: {
          200: { description: "Cart or wishlist items" },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/cart/{itemId}": {
      patch: {
        tags: ["Cart"],
        summary: "Update cart item quantity",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "itemId", in: "path", required: true, schema: { type: "string" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["quantity"],
                properties: { quantity: { type: "integer", minimum: 0 } },
              },
            },
          },
        },
        responses: {
          200: { description: "Cart updated" },
          401: { description: "Unauthorized" },
        },
      },
      delete: {
        tags: ["Cart"],
        summary: "Remove an item from cart",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "itemId", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: {
          200: { description: "Item deleted" },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/cart/clear": {
      delete: {
        tags: ["Cart"],
        summary: "Clear active cart items",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Cart cleared" },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/order/new": {
      post: {
        tags: ["Orders"],
        summary: "Create a new order",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["orderItems", "shippingInfo", "paymentInfo"],
                properties: {
                  orderItems: {
                    type: "array",
                    items: { $ref: "#/components/schemas/OrderItemInput" },
                  },
                  shippingInfo: { $ref: "#/components/schemas/ShippingInfo" },
                  paymentInfo: {
                    type: "object",
                    required: ["method"],
                    properties: {
                      method: {
                        type: "string",
                        enum: ["COD", "UPI", "CARD", "NET_BANKING", "WALLET"],
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Order created successfully" },
          400: { description: "Validation or stock error" },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/order/mine": {
      get: {
        tags: ["Orders"],
        summary: "Get logged-in user's orders",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "User orders list" },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/order/{id}": {
      get: {
        tags: ["Orders"],
        summary: "Get single order by ID",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: {
          200: { description: "Order details" },
          403: { description: "Forbidden" },
          404: { description: "Order not found" },
        },
      },
    },
    "/api/order/{id}/cancel": {
      patch: {
        tags: ["Orders"],
        summary: "Cancel an order (triggers refund if paid online)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: {
          200: { description: "Order cancelled successfully" },
          400: { description: "Order cannot be cancelled" },
          404: { description: "Order not found" },
        },
      },
    },
    "/api/payment/key": {
      get: {
        tags: ["Payments"],
        summary: "Get public Razorpay Key ID",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Razorpay public key" },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/payment/create": {
      post: {
        tags: ["Payments"],
        summary: "Create a Razorpay order for an existing unpaid online order",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["orderId"],
                properties: {
                  orderId: { type: "string", example: "6ae8a9b176c3399d15c4f378" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Razorpay order and Payment record returned" },
          400: { description: "Invalid order, COD order, cancelled, or already paid" },
          404: { description: "Order not found" },
        },
      },
    },
    "/api/payment/verify": {
      post: {
        tags: ["Payments"],
        summary: "Verify Razorpay payment signature and mark order PAID",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["razorpay_order_id", "razorpay_payment_id", "razorpay_signature"],
                properties: {
                  razorpay_order_id: { type: "string" },
                  razorpay_payment_id: { type: "string" },
                  razorpay_signature: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Payment verified successfully" },
          400: { description: "Missing fields, invalid signature, or out of stock" },
          404: { description: "Payment or order not found" },
        },
      },
    },
    "/api/payment/fail": {
      post: {
        tags: ["Payments"],
        summary: "Record a failed Razorpay payment attempt",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  razorpay_order_id: { type: "string" },
                  orderId: { type: "string" },
                  reason: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Payment failure recorded" },
          400: { description: "Invalid payload" },
        },
      },
    },
    "/api/payment/mine": {
      get: {
        tags: ["Payments"],
        summary: "Get logged-in user's payment history",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "List of user payments" },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/payment/order/{orderId}": {
      get: {
        tags: ["Payments"],
        summary: "Get payments associated with an order",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "orderId", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: {
          200: { description: "Payments for the order" },
          403: { description: "Forbidden" },
          404: { description: "Order not found" },
        },
      },
    },
    "/api/order/admin/all": {
      get: {
        tags: ["Admin"],
        summary: "List all orders across all users (Admin only)",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "All orders with customer details" },
          403: { description: "Admin access required" },
        },
      },
    },
    "/api/order/admin/{id}/status": {
      patch: {
        tags: ["Admin"],
        summary: "Update order delivery status (Admin only)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["orderStatus"],
                properties: {
                  orderStatus: {
                    type: "string",
                    enum: ["Processing", "Placed", "Shipped", "Delivered", "Cancelled", "Returned"],
                  },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Order delivery status updated" },
          400: { description: "Invalid status or order ID" },
          403: { description: "Admin access required" },
          404: { description: "Order not found" },
        },
      },
    },
    "/api/payment/admin/all": {
      get: {
        tags: ["Admin"],
        summary: "List all payment records across all users (Admin only)",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "All payments list" },
          403: { description: "Admin access required" },
        },
      },
    },
    "/api/payment/webhook": {
      post: {
        tags: ["Payments"],
        summary: "Razorpay webhook receiver (payment.captured / payment.failed)",
        parameters: [
          {
            name: "x-razorpay-signature",
            in: "header",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: { description: "Webhook processed" },
          400: { description: "Invalid webhook signature" },
        },
      },
    },
  },
};

module.exports = swaggerSpec;
