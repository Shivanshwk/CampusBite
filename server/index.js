import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { cafes, inventoryItems, menuItems } from './catalog.js';
import { InventoryItem, MenuItem, Order, User } from './models.js';

const app = express();
const port = Number(process.env.PORT || 5000);
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  console.error('JWT_SECRET is required. Copy .env.example to .env and set a private secret.');
  process.exit(1);
}

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '20kb' }));
app.use('/images', express.static('public/images'));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false }));

const requireDatabase = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: 'Database is unavailable. Start MongoDB and check MONGODB_URI.' });
  }
  next();
};

const requireAuth = (req, res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ message: 'Please sign in to continue.' });
  try {
    req.user = jwt.verify(token, jwtSecret);
    next();
  } catch {
    return res.status(401).json({ message: 'Your session expired. Please sign in again.' });
  }
};

const requireRole = (role) => (req, res, next) => {
  if (req.user.role !== role) return res.status(403).json({ message: 'You do not have permission to do that.' });
  next();
};

const createToken = (user) => jwt.sign({
  id: user.id,
  role: user.role,
  name: user.name,
  studentId: user.studentId,
  cafeId: user.cafeId
}, jwtSecret, { expiresIn: '7d' });

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});

app.get('/api/cafes', (req, res) => res.json(cafes));
app.get('/api/payment-config', (req, res) => {
  const upiIds = Object.fromEntries(cafes.map((cafe) => {
    const cafeKey = cafe.id.replace(/-/g, '_').toUpperCase();
    return [cafe.id, process.env[`UPI_ID_${cafeKey}`] || process.env.UPI_ID || ''];
  }));
  res.json({ upiIds });
});

app.get('/api/menu', async (req, res, next) => {
  try {
    const cafeId = req.query.cafeId;
    if (mongoose.connection.readyState !== 1) {
      return res.json(menuItems.filter((item) => !cafeId || item.cafeId === cafeId).map((item) => ({ ...item, available: true })));
    }
    const filter = { available: true };
    if (cafeId) filter.cafeId = cafeId;
    res.json(await MenuItem.find(filter).sort({ cafeId: 1, itemId: 1 }).lean());
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/register', requireDatabase, async (req, res, next) => {
  try {
    const { name, studentId, email, password, role = 'student', cafeId, inviteCode } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedId = String(studentId || '').trim().toLowerCase();
    if (!name?.trim() || !normalizedId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ message: 'Enter your name, campus ID, valid email and a password of at least 8 characters.' });
    }
    if (!['student', 'admin'].includes(role)) return res.status(400).json({ message: 'Choose a valid account type.' });
    if (role === 'admin' && (!process.env.ADMIN_INVITE_CODE || inviteCode !== process.env.ADMIN_INVITE_CODE)) {
      return res.status(403).json({ message: 'A valid cafe-owner invite code is required to create an admin account.' });
    }
    if (role === 'admin' && !cafes.some((cafe) => cafe.id === cafeId)) {
      return res.status(400).json({ message: 'Choose the cafe you manage.' });
    }
    if (await User.exists({ $or: [{ email: normalizedEmail }, { studentId: normalizedId }] })) {
      return res.status(409).json({ message: 'That email or campus ID is already registered. Try signing in instead.' });
    }
    const user = await User.create({
      name: name.trim(),
      studentId: normalizedId,
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 12),
      role,
      cafeId: role === 'admin' ? cafeId : null
    });
    res.status(201).json({ token: createToken(user), user: { name: user.name, studentId: user.studentId, email: user.email, role: user.role, cafeId: user.cafeId } });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/login', requireDatabase, async (req, res, next) => {
  try {
    const identifier = String(req.body.identifier || '').trim().toLowerCase();
    const password = req.body.password;
    const user = await User.findOne({ $or: [{ email: identifier }, { studentId: identifier }] });
    if (!user || typeof password !== 'string' || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'That ID/email and password combination was not found.' });
    }
    res.json({ token: createToken(user), user: { name: user.name, studentId: user.studentId, email: user.email, role: user.role, cafeId: user.cafeId } });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/change-password', requireDatabase, requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (typeof newPassword !== 'string' || newPassword.length < 8) return res.status(400).json({ message: 'Your new password must be at least 8 characters.' });
    const user = await User.findById(req.user.id);
    if (!user || !(await bcrypt.compare(currentPassword || '', user.passwordHash))) return res.status(400).json({ message: 'Your current password did not match.' });
    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();
    res.json({ message: 'Password updated. Use your new password the next time you sign in.' });
  } catch (error) {
    next(error);
  }
});

app.post('/api/orders', requireDatabase, requireAuth, requireRole('student'), async (req, res, next) => {
  try {
    const { cafeId, items, paymentMethod, offerCode } = req.body;
    const allowedPayments = ['Cash on delivery', 'UPI QR', 'UPI app'];
    const cafe = cafes.find((entry) => entry.id === cafeId);
    if (!cafe || !Array.isArray(items) || items.length === 0 || items.length > 30) {
      return res.status(400).json({ message: 'Your cart is empty or contains an invalid cafe.' });
    }
    if (!allowedPayments.includes(paymentMethod)) return res.status(400).json({ message: 'Choose a valid payment option.' });
    const cafeKey = cafe.id.replace(/-/g, '_').toUpperCase();
    const merchantUpiId = process.env[`UPI_ID_${cafeKey}`] || process.env.UPI_ID || '';
    if (paymentMethod !== 'Cash on delivery' && !/^[\w.-]+@[\w.-]+$/.test(merchantUpiId)) {
      return res.status(503).json({ message: 'Online payment is not configured for this cafe yet.' });
    }
    const quantities = new Map();
    for (const line of items) {
      if (!line || typeof line.itemId !== 'string' || !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 10) {
        return res.status(400).json({ message: 'Each item quantity must be between 1 and 10.' });
      }
      quantities.set(line.itemId, (quantities.get(line.itemId) || 0) + line.quantity);
    }
    if ([...quantities.values()].some((quantity) => quantity > 10)) return res.status(400).json({ message: 'An item cannot exceed 10 per order.' });
    const catalog = await MenuItem.find({ itemId: { $in: [...quantities.keys()] }, cafeId, available: true }).lean();
    if (catalog.length !== quantities.size) return res.status(400).json({ message: 'One or more items are unavailable. Please refresh your cart.' });
    const orderItems = catalog.map((item) => ({
      itemId: item.itemId,
      name: item.name,
      quantity: quantities.get(item.itemId),
      unitPrice: item.price,
      dietary: item.dietary
    }));
    const subtotal = orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    let discount = 0;
    let appliedOffer = null;
    if (offerCode) {
      if (typeof offerCode !== 'string' || offerCode.trim().toUpperCase() !== 'SAVE10') {
        return res.status(400).json({ message: 'That offer code is invalid or expired.' });
      }
      appliedOffer = 'SAVE10';
      discount = Math.round(subtotal * 0.1 * 100) / 100;
    }
    const total = subtotal - discount;
    const isOnlinePayment = paymentMethod !== 'Cash on delivery';
    const token = `CB${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const order = await Order.create({
      token,
      userId: req.user.id,
      customerName: req.user.name,
      studentId: req.user.studentId,
      cafeId,
      items: orderItems,
      subtotal,
      discount,
      offerCode: appliedOffer,
      total,
      paymentMethod,
      paymentStatus: isOnlinePayment ? 'pending' : 'cash_due',
      status: isOnlinePayment ? 'awaiting_payment' : 'received'
    });
    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
});

app.get('/api/orders', requireDatabase, requireAuth, async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin'
      ? { cafeId: req.user.cafeId }
      : { userId: req.user.id };
    res.json(await Order.find(filter).sort({ createdAt: -1 }).lean());
  } catch (error) {
    next(error);
  }
});

app.post('/api/orders/:id/confirm-payment', requireDatabase, requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, cafeId: req.user.cafeId });
    if (!order) return res.status(404).json({ message: 'Order not found for your cafe.' });
    if (order.paymentMethod === 'Cash on delivery' || order.status !== 'awaiting_payment' || order.paymentStatus !== 'pending') {
      return res.status(409).json({ message: 'This order is not awaiting an online payment verification.' });
    }
    order.paymentStatus = 'paid';
    order.status = 'received';
    await order.save();
    res.json(order);
  } catch (error) {
    next(error);
  }
});

app.get('/api/inventory', requireDatabase, requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    res.json(await InventoryItem.find({ cafeId: req.user.cafeId }).sort({ name: 1 }).lean());
  } catch (error) {
    next(error);
  }
});

app.post('/api/inventory', requireDatabase, requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const { name, quantity, unit, lowStockAt } = req.body;
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 80 || typeof unit !== 'string' || !unit.trim() || unit.trim().length > 16 ||
      !Number.isFinite(quantity) || quantity < 0 || !Number.isFinite(lowStockAt) || lowStockAt < 0) {
      return res.status(400).json({ message: 'Enter a material name, unit, available quantity and low-stock threshold.' });
    }
    const item = await InventoryItem.create({
      inventoryId: crypto.randomUUID(),
      cafeId: req.user.cafeId,
      name: name.trim(),
      quantity,
      unit: unit.trim(),
      lowStockAt
    });
    res.status(201).json(item);
  } catch (error) {
    next(error);
  }
});

app.patch('/api/inventory/:id', requireDatabase, requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const updates = {};
    for (const field of ['quantity', 'lowStockAt']) {
      if (req.body[field] !== undefined) {
        if (!Number.isFinite(req.body[field]) || req.body[field] < 0) return res.status(400).json({ message: 'Stock quantities and reorder thresholds must be zero or more.' });
        updates[field] = req.body[field];
      }
    }
    if (req.body.name !== undefined) {
      if (typeof req.body.name !== 'string' || !req.body.name.trim() || req.body.name.trim().length > 80) return res.status(400).json({ message: 'Enter a valid material name.' });
      updates.name = req.body.name.trim();
    }
    if (req.body.unit !== undefined) {
      if (typeof req.body.unit !== 'string' || !req.body.unit.trim() || req.body.unit.trim().length > 16) return res.status(400).json({ message: 'Enter a valid stock unit.' });
      updates.unit = req.body.unit.trim();
    }
    if (Object.keys(updates).length === 0) return res.status(400).json({ message: 'Provide at least one inventory field to update.' });
    const item = await InventoryItem.findOneAndUpdate(
      { inventoryId: req.params.id, cafeId: req.user.cafeId },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!item) return res.status(404).json({ message: 'Inventory item not found for your cafe.' });
    res.json(item);
  } catch (error) {
    next(error);
  }
});

app.delete('/api/inventory/:id', requireDatabase, requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const item = await InventoryItem.findOneAndDelete({ inventoryId: req.params.id, cafeId: req.user.cafeId });
    if (!item) return res.status(404).json({ message: 'Inventory item not found for your cafe.' });
    res.json({ message: 'Material removed from your cafe inventory.' });
  } catch (error) {
    next(error);
  }
});

app.patch('/api/orders/:id/status', requireDatabase, requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const transitions = { awaiting_payment: [], received: ['preparing', 'cancelled'], preparing: ['ready', 'cancelled'], ready: ['completed'], completed: [], cancelled: [] };
    if (!Object.hasOwn(transitions, req.body.status)) return res.status(400).json({ message: 'Choose a valid order status.' });
    const order = await Order.findOne({ _id: req.params.id, cafeId: req.user.cafeId });
    if (!order) return res.status(404).json({ message: 'Order not found for your cafe.' });
    if (!transitions[order.status].includes(req.body.status)) return res.status(409).json({ message: `An order cannot move from ${order.status} to ${req.body.status}.` });
    order.status = req.body.status;
    if (req.body.status === 'completed' && order.paymentMethod === 'Cash on delivery') order.paymentStatus = 'paid';
    await order.save();
    res.json(order);
  } catch (error) {
    next(error);
  }
});

app.use((error, req, res, next) => {
  console.error('API request failed:', error);
  if (error.code === 11000) return res.status(409).json({ message: 'That account detail or order token is already in use.' });
  res.status(500).json({ message: 'Something went wrong while processing your request. Please try again.' });
});

let databaseConnecting = false;
let databaseInitialized = false;
async function connectDatabase() {
  if (!process.env.MONGODB_URI || databaseInitialized || databaseConnecting) return;
  databaseConnecting = true;
  try {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    }
    await MenuItem.bulkWrite(menuItems.map((item) => {
      const menuRecord = { itemId: item.id, cafeId: item.cafeId, name: item.name, emoji: item.emoji, price: item.price, dietary: item.dietary };
      if (item.image) menuRecord.image = item.image;
      return {
        updateOne: {
          filter: { itemId: item.id },
          update: { $setOnInsert: menuRecord },
          upsert: true
        }
      };
    }));
    await InventoryItem.bulkWrite(inventoryItems.map((item) => ({
      updateOne: {
        filter: { inventoryId: item.inventoryId },
        update: { $setOnInsert: item },
        upsert: true
      }
    })));
    await Order.collection.updateMany(
      { paymentStatus: { $exists: false } },
      [{
        $set: {
          subtotal: { $ifNull: ['$subtotal', '$total'] },
          discount: { $ifNull: ['$discount', 0] },
          paymentStatus: {
            $cond: [
              { $in: ['$paymentMethod', ['Cash on pickup', 'Cash on delivery']] },
              'cash_due',
              'pending'
            ]
          },
          status: {
            $cond: [
              { $in: ['$paymentMethod', ['Cash on pickup', 'Cash on delivery']] },
              { $ifNull: ['$status', 'received'] },
              'awaiting_payment'
            ]
          }
        }
      }]
    );
    databaseInitialized = true;
    console.log(`MongoDB connected; ${menuItems.length} menu items and ${inventoryItems.length} inventory records are ready.`);
  } catch (error) {
    console.error('MongoDB connection or menu initialization failed:', error.message);
  } finally {
    databaseConnecting = false;
  }
}

async function start() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set. Public cafe menus will load, but sign-in and orders need MongoDB.');
  } else {
    await connectDatabase();
    const retry = setInterval(connectDatabase, 5000);
    retry.unref();
  }
  app.listen(port, () => console.log(`CampusBite API listening at http://localhost:${port}`));
}

start();
