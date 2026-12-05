const mongoose = require('mongoose');

// Product schema: tells MongoDB which details a product will have.
const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: {
    type: String,
    required: true,
  },
  offerPrice: { type: Number, required: true },
  price: { type: Number, required: true },
  image: { type: String, default: '' },
  description: { type: String, default: '' },
  featured: { type: Boolean, default: false },
  ratings: {
    type: Number,
    default: 0,
  },
  stock: {
    type: Number,
    required: true,
    default: 0
  },
  numberOFReviews: {
    type: Number,
    default: 0
  },
  reviews: [
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
      },
      name: {
        type: String,
        required: true
      },
      rating: {
        type: Number,
        required: true
      },
      comment: {
        type: String,
        required: true
      }
    }
  ],
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });



const Product = mongoose.model('Product', productSchema);


module.exports = { Product };
