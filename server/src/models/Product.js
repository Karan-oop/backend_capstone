import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, required: [true, 'Description is required'], maxlength: 3000 },
    brand: { type: String, trim: true, default: '' },
    price: { type: Number, required: true, min: [0, 'Price cannot be negative'] },
    comparePrice: { type: Number, min: 0, default: 0 }, // original "MRP" shown struck-through
    images: { type: [String], default: [] },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    stock: { type: Number, required: true, min: [0, 'Stock cannot be negative'], default: 0 },
    sizes: { type: [String], default: [] },
    colors: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    status: { type: String, enum: ['active', 'draft'], default: 'active', index: true },
    featured: { type: Boolean, default: false },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    numReviews: { type: Number, default: 0 },
    sold: { type: Number, default: 0 },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', brand: 'text', tags: 'text' });

export default mongoose.model('Product', productSchema);
