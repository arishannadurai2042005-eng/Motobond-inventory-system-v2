const m = require('mongoose'), S = m.Schema, ref = n => ({ type: S.Types.ObjectId, ref: n });
const Item = m.model('Item', new S({
  name: { type: String, required: [true, 'Name is required'], trim: true },
  sku: { type: String, required: [true, 'SKU is required'], unique: true, uppercase: true, trim: true },
  family: { type: String, required: [true, 'Tape family is required'] },
  brand: String, width: { type: Number, min: 0 }, thickness: { type: Number, min: 0 },
  stdLength: { type: Number, required: [true, 'Standard roll length is required'], min: 1 },
  buyPrice: { type: Number, min: 0, default: 0 }, sellPrice: { type: Number, min: 0, default: 0 },
  minLevel: { type: Number, min: 0, default: 0 }, active: { type: Boolean, default: true }
}, { timestamps: true }));
const Supplier = m.model('Supplier', new S({
  name: { type: String, required: [true, 'Supplier name is required'], unique: true, trim: true },
  contact: String, phone: String, email: String, city: String
}, { timestamps: true }));
const Reel = m.model('Reel', new S({
  code: { type: String, unique: true, required: true }, item: { ...ref('Item'), index: true }, supplier: ref('Supplier'),
  startLen: { type: Number, required: true }, leftLen: { type: Number, required: true, min: 0 },
  cost: { type: Number, default: 0 }, state: { type: String, enum: ['live', 'used', 'damaged'], default: 'live', index: true },
  ref: String, boughtOn: { type: Date, default: Date.now }
}));
const Movement = m.model('Movement', new S({
  kind: { type: String, enum: ['receipt', 'cut', 'adjust', 'writeoff'], required: true, index: true },
  item: { ...ref('Item'), index: true }, supplier: ref('Supplier'), reel: ref('Reel'), code: String,
  qty: Number, from: Number, to: Number, note: String, ref: String, at: { type: Date, default: Date.now, index: true }
}));
const Enquiry = m.model('Enquiry', new S({ name: String, email: String, company: String, message: String }, { timestamps: true }));
const Seq = m.model('Seq', new S({ _id: String, n: { type: Number, default: 0 } }));
module.exports = { Item, Supplier, Reel, Movement, Enquiry, Seq };
