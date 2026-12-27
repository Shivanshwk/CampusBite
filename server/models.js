import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  studentId: { type: String, required: true, unique: true, lowercase: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['student', 'admin'], required: true },
  cafeId: { type: String, default: null }
}, { timestamps: true });

const menuItemSchema = new mongoose.Schema({
  itemId: { type: String, required: true, unique: true },
  cafeId: { type: String, required: true, index: true },
  name: { type: String, required: true, trim: true },
  emoji: { type: String, default: '🍽️' },
  image: String,
  price: { type: Number, required: true, min: 1 },
  dietary: { type: String, enum: ['veg', 'non-veg', 'vegan'], required: true },
  available: { type: Boolean, default: true }
}, { timestamps: true });

const inventoryItemSchema = new mongoose.Schema({
  inventoryId: { type: String, required: true, unique: true },
  cafeId: { type: String, required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  quantity: { type: Number, required: true, min: 0 },
  unit: { type: String, required: true, trim: true, maxlength: 16 },
  lowStockAt: { type: Number, required: true, min: 0 }
}, { timestamps: true });

const orderSchema = new mongoose.Schema({
  token: { type: String, required: true, unique: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  customerName: { type: String, required: true },
  studentId: { type: String, required: true },
  cafeId: { type: String, required: true, index: true },
  items: [{
    itemId: String,
    name: String,
    quantity: { type: Number, min: 1 },
    unitPrice: Number,
    dietary: String
  }],
  total: { type: Number, required: true, min: 0 },
  subtotal: { type: Number, required: true, min: 0, default: 0 },
  discount: { type: Number, default: 0, min: 0 },
  offerCode: { type: String, default: null },
  paymentMethod: { type: String, required: true },
  transactionId: { type: String, default: null },
  paymentStatus: { type: String, enum: ['cash_due', 'pending', 'paid'], required: true, default: 'cash_due' },
  status: { type: String, enum: ['awaiting_payment', 'received', 'preparing', 'ready', 'completed', 'cancelled'], default: 'received' }
}, { timestamps: true });

export const User = mongoose.model('User', userSchema);
export const MenuItem = mongoose.model('MenuItem', menuItemSchema);
export const InventoryItem = mongoose.model('InventoryItem', inventoryItemSchema);
export const Order = mongoose.model('Order', orderSchema);
