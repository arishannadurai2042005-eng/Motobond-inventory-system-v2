require('dotenv').config();
const express = require('express'), cors = require('cors'), mongoose = require('mongoose'), path = require('path'), fs = require('fs');
const { Item, Supplier, Reel, Movement, Enquiry, Seq } = require('./models');
const app = express(); app.use(cors(), express.json());
const fail = (m, s = 400) => Object.assign(new Error(m), { status: s });
const wrap = f => (q, s) => f(q, s).catch(e => s.status(e.status || (['ValidationError', 'CastError'].includes(e.name) ? 400 : e.code === 11000 ? 409 : 500))
  .json({ error: e.code === 11000 ? 'That name or SKU is already in use' : e.message }));
const pos = (v, l) => { const x = Number(v); if (!(x > 0)) throw fail(l + ' must be more than 0'); return x; };
const rx = s => new RegExp(String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
const LIVE = { state: 'live', leftLen: { $gt: 0 } };
const round = x => Math.round(x * 1000) / 1000;
const withStock = async list => {
  const agg = await Reel.aggregate([{ $match: LIVE }, { $group: { _id: '$item', rolls: { $sum: 1 }, metres: { $sum: '$leftLen' } } }]);
  const by = Object.fromEntries(agg.map(x => [String(x._id), x]));
  return list.map(i => { const s = by[String(i._id)] || {}, metres = Math.round((s.metres || 0) * 100) / 100;
    return { ...i, rolls: s.rolls || 0, metres, low: i.active && metres < i.minLevel }; });
};

// catalogue
app.get('/api/families', wrap(async (_, s) => s.json((await Item.distinct('family')).sort())));
app.get('/api/items', wrap(async (q, s) => {
  const f = {}, { q: t, family, live } = q.query;
  if (t) f.$or = [{ name: rx(t) }, { sku: rx(t) }];
  if (family) f.family = family;
  if (live) f.active = true;
  s.json(await withStock(await Item.find(f).sort('name').lean()));
}));
app.post('/api/items', wrap(async (q, s) => s.status(201).json(await Item.create(q.body))));
app.put('/api/items/:id', wrap(async (q, s) => {
  const x = await Item.findByIdAndUpdate(q.params.id, q.body, { new: true, runValidators: true });
  if (!x) throw fail('Item not found', 404); s.json(x);
}));
app.patch('/api/items/:id/toggle', wrap(async (q, s) => {
  const x = await Item.findById(q.params.id); if (!x) throw fail('Item not found', 404);
  x.active = !x.active; await x.save(); s.json(x);
}));
app.get('/api/items/:id/reels', wrap(async (q, s) => s.json(await Reel.find({ item: q.params.id, ...LIVE }).populate('supplier', 'name').sort('code'))));

// suppliers
app.get('/api/suppliers', wrap(async (_, s) => s.json(await Supplier.find().sort('name'))));
app.post('/api/suppliers', wrap(async (q, s) => s.status(201).json(await Supplier.create(q.body))));
app.put('/api/suppliers/:id', wrap(async (q, s) => {
  const x = await Supplier.findByIdAndUpdate(q.params.id, q.body, { new: true, runValidators: true });
  if (!x) throw fail('Supplier not found', 404); s.json(x);
}));
app.get('/api/suppliers/:id/history', wrap(async (q, s) =>
  s.json(await Movement.find({ supplier: q.params.id, kind: 'receipt' }).populate('item', 'name sku').sort('-at').limit(300))));

// stock movements
app.post('/api/receive', wrap(async (q, s) => {
  const { item, supplier, count, length, cost, ref, date } = q.body;
  const n = Math.floor(pos(count, 'Roll count')), len = pos(length, 'Length per roll');
  if (n > 500) throw fail('Receive at most 500 rolls at a time');
  if (!(await Item.exists({ _id: item, active: true }))) throw fail('Choose an active item');
  if (!(await Supplier.exists({ _id: supplier }))) throw fail('Choose a supplier');
  const end = (await Seq.findOneAndUpdate({ _id: 'reel' }, { $inc: { n } }, { new: true, upsert: true })).n;
  const docs = Array.from({ length: n }, (_, i) => ({ code: 'RL-' + String(end - n + 1 + i).padStart(6, '0'), item, supplier,
    startLen: len, leftLen: len, cost: Number(cost) || 0, ref, boughtOn: date || new Date() }));
  const made = await Reel.insertMany(docs);
  await Movement.insertMany(made.map(r => ({ kind: 'receipt', item, supplier, reel: r._id, code: r.code, qty: len, from: 0, to: len, ref })));
  s.status(201).json({ codes: made.map(r => r.code) });
}));
app.post('/api/cut', wrap(async (q, s) => {
  const qty = pos(q.body.qty, 'Cut length'), cur = await Reel.findById(q.body.reel);
  if (!cur) throw fail('Choose a roll', 404);
  if (cur.state !== 'live') throw fail(`${cur.code} is ${cur.state} and cannot be cut`);
  // atomic: only matches while enough tape is still on the roll
  const r = await Reel.findOneAndUpdate({ _id: cur._id, state: 'live', leftLen: { $gte: qty } }, { $inc: { leftLen: -qty } }, { new: true });
  if (!r) throw fail(`Only ${cur.leftLen} m is left on ${cur.code}`);
  r.leftLen = round(r.leftLen); if (r.leftLen < 0.001) { r.leftLen = 0; r.state = 'used'; }
  await r.save();
  await Movement.create({ kind: 'cut', item: r.item, reel: r._id, code: r.code, qty, from: round(r.leftLen + qty), to: r.leftLen, note: q.body.note });
  s.json(r);
}));
app.post('/api/writeoff', wrap(async (q, s) => {
  const r = await Reel.findById(q.body.reel); if (!r) throw fail('Roll not found', 404);
  if (r.state === 'damaged') throw fail('Roll is already written off');
  const was = r.leftLen; r.state = 'damaged'; await r.save();
  await Movement.create({ kind: 'writeoff', item: r.item, reel: r._id, code: r.code, qty: was, from: was, to: 0, note: q.body.note || 'Damaged or unusable' });
  s.json(r);
}));
app.post('/api/adjust', wrap(async (q, s) => {
  const r = await Reel.findById(q.body.reel); if (!r) throw fail('Roll not found', 404);
  const to = Number(q.body.to); if (!(to >= 0) || to > r.startLen) throw fail(`Enter a length between 0 and ${r.startLen} m`);
  const was = r.leftLen; r.leftLen = to; r.state = to === 0 ? 'used' : 'live'; await r.save();
  await Movement.create({ kind: 'adjust', item: r.item, reel: r._id, code: r.code, qty: round(to - was), from: was, to, note: q.body.note || 'Length corrected' });
  s.json(r);
}));
app.get('/api/movements', wrap(async (q, s) => {
  const f = {}, { kind, q: t } = q.query;
  if (kind) f.kind = kind;
  if (t) { const ids = await Item.find({ $or: [{ name: rx(t) }, { sku: rx(t) }] }).select('_id'); f.$or = [{ code: rx(t) }, { item: { $in: ids.map(i => i._id) } }]; }
  s.json(await Movement.find(f).populate('item', 'name sku').populate('supplier', 'name').sort('-at').limit(200));
}));
app.delete('/api/movements/:id', wrap(async (q, s) => {
  if (!(await Movement.findByIdAndDelete(q.params.id))) throw fail('Entry not found', 404); s.json({ ok: true });
}));

// admin overview + website enquiries
app.get('/api/overview', wrap(async (_, s) => {
  const [total, active, [t], items, recent] = await Promise.all([
    Item.countDocuments(), Item.countDocuments({ active: true }),
    Reel.aggregate([{ $match: LIVE }, { $group: { _id: null, rolls: { $sum: 1 }, metres: { $sum: '$leftLen' },
      value: { $sum: { $multiply: [{ $divide: ['$leftLen', '$startLen'] }, '$cost'] } } } }]),
    Item.find({ active: true }).lean(), Movement.find().populate('item', 'name sku').sort('-at').limit(8)]);
  const low = (await withStock(items)).filter(i => i.low).sort((a, b) => a.metres - b.metres);
  s.json({ total, active, rolls: t?.rolls || 0, metres: t?.metres || 0, value: t?.value || 0, low, recent });
}));
app.post('/api/enquiry', wrap(async (q, s) => {
  const { name, email, message } = q.body;
  if (!name || !/^\S+@\S+\.\S+$/.test(email || '') || !message) throw fail('Add your name, a valid email and a message');
  await Enquiry.create(q.body); s.status(201).json({ ok: true });
}));

// serve the built website when it exists (single-service deploy)
const dist = path.join(__dirname, '../client/dist');
if (fs.existsSync(dist)) { app.use(express.static(dist)); app.get(/^(?!\/api).*/, (_, s) => s.sendFile(path.join(dist, 'index.html'))); }

mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/motobond_v2')
  .then(() => app.listen(process.env.PORT || 5000, () => console.log('Motobond API running on port ' + (process.env.PORT || 5000))))
  .catch(e => { console.error('Database connection failed:', e.message); process.exit(1); });
