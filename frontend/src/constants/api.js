export const BASE_URL = import.meta.env.VITE_BACKEND_BASE_URL

//products api endpoints
export const FEATURED_PRODUCTS = `${BASE_URL}/api/products/featured`
export const SINGLE_PRODUCT = (id) => (`${BASE_URL}/api/products/${id}`)
export const GET_ALL_PRODUCTS = `${BASE_URL}/api/products`
export const CREATE_PRODUCT = `${BASE_URL}/api/product`
export const UPDATE_PRODUCT = (id) => `${BASE_URL}/api/products/${id}`
export const DELETE_PRODUCT = (id) => `${BASE_URL}/api/products/${id}`

//users api endpoints
export const LOGIN_USER = `${BASE_URL}/api/users/login`
export const REGISTER_USER = `${BASE_URL}/api/users/register`
export const USER_PROFILE = `${BASE_URL}/api/users/me`
export const FORGOT_PASSWORD = `${BASE_URL}/api/users/forgot-password`
export const RESET_PASSWORD = (token) => `${BASE_URL}/api/users/reset-password/${token}`

//cart api endpoints
export const ADD_TO_CART = `${BASE_URL}/api/cart/add`
export const GET_CART = `${BASE_URL}/api/cart/details`
export const UPDATE_CART_ITEM = (itemId) => `${BASE_URL}/api/cart/${itemId}`
export const DELETE_CART_ITEM = (itemId) => `${BASE_URL}/api/cart/${itemId}`
export const CLEAR_CART = `${BASE_URL}/api/cart/clear`

//orders api endpoints
export const CREATE_ORDER = `${BASE_URL}/api/order/new`
export const GET_MY_ORDERS = `${BASE_URL}/api/order/mine`
export const GET_ORDER_BY_ID = (id) => `${BASE_URL}/api/order/${id}`
export const CANCEL_ORDER = (id) => `${BASE_URL}/api/order/${id}/cancel`

//admin order & payment api endpoints
export const ADMIN_ALL_ORDERS = `${BASE_URL}/api/order/admin/all`
export const ADMIN_UPDATE_ORDER_STATUS = (id) => `${BASE_URL}/api/order/admin/${id}/status`
export const ADMIN_ALL_PAYMENTS = `${BASE_URL}/api/payment/admin/all`

//payment api endpoints
export const GET_RAZORPAY_KEY = `${BASE_URL}/api/payment/key`
export const CREATE_PAYMENT = `${BASE_URL}/api/payment/create`
export const VERIFY_PAYMENT = `${BASE_URL}/api/payment/verify`
export const FAIL_PAYMENT = `${BASE_URL}/api/payment/fail`
export const GET_MY_PAYMENTS = `${BASE_URL}/api/payment/mine`
export const GET_PAYMENT_BY_ORDER = (orderId) => `${BASE_URL}/api/payment/order/${orderId}`