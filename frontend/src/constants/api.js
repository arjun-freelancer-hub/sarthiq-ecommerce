export const BASE_URL = import.meta.env.VITE_BACKEND_BASE_URL

//products api endpoints
export const FEATURED_PRODUCTS = `${BASE_URL}/api/products/featured`
export const SINGLE_PRODUCT = (id) => (`${BASE_URL}/api/products/${id}`)
export const GET_ALL_PRODUCTS = `${BASE_URL}/api/products`

//users api endpoints
export const LOGIN_USER = `${BASE_URL}/api/users/login`
export const REGISTER_USER = `${BASE_URL}/api/users/register`