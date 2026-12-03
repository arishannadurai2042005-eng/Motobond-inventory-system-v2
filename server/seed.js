require('dotenv').config();
const mongoose = require('mongoose');
const { Item, Supplier, Reel, Movement, Seq } = require('./models');
let seed = 11; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)], ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const fams = [['Foam Mount', 'FMT'], ['Acrylic Bond', 'ACB'], ['Crepe Masking', 'CRM'], ['Polyester Film', 'PEF'], ['Foil Shield', 'FOS'],
  ['Vinyl Insulation', 'VIN'], ['Cloth Utility', 'CLU'], ['Transfer Film', 'TRN'], ['Reflective Sheet', 'RFS'], ['Surface Guard', 'SGD']];
const grades = ['Standard', 'Strong-Hold', 'Heat-Proof', 'Premium'], widths = [10, 15, 24, 36, 48], brands = ['3M', 'Tesa', 'Nitto', 'Scapa', 'Lintec', 'Berry'];
const sup = [['Apex Adhesive Supplies', 'Meera Nair', 'Chennai'], ['Kaveri Tape Traders', 'Suresh Babu', 'Bengaluru'], ['Deccan Film & Foam', 'Imran Shaikh', 'Pune'],
  ['Westline Polymers', 'Hetal Mehta', 'Surat'], ['Orient Bonding Co.', 'Rahul Sen', 'Kolkata'], ['Southern Industrial Tapes', 'Divya Raj', 'Hosur'],
  ['Gujarat Roll Mart', 'Kiran Patel', 'Vadodara'], ['Nilgiri Surface Products', 'Anil Kumar', 'Coimbatore']];
(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/motobond_v2');
  await Promise.all([Item, Supplier, Reel, Movement, Seq].map(M => M.deleteMany({})));
  const suppliers = await Supplier.insertMany(sup.map(([name, contact, city], i) => ({ name, contact, city, phone: `+91 9${ri(100000000, 999999999)}`, email: `orders${i + 1}@supplier-demo.example` })));
  let k = 1; const items = [];
  for (const [family, code] of fams) for (const w of widths) for (let g = 0; g < 4; g++) {
    const std = [33, 50, 66, 100][g], buy = ri(380, 3000);
    items.push({ name: `${family} ${w}mm ${grades[g]}`, sku: `MBI-${code}-${String(k++).padStart(3, '0')}`, family, brand: pick(brands), width: w,
      thickness: +(0.07 + g * 0.05 + rnd() * 0.04).toFixed(2), stdLength: std, buyPrice: buy, sellPrice: Math.round(buy * 1.32), minLevel: std * ri(1, 3) });
  }
  const made = await Item.insertMany(items), reels = [], moves = [], day = d => new Date(Date.now() - d * 864e5); let n = 0;
  for (const it of made) { const count = rnd() < 0.1 ? 0 : ri(1, 5);
    for (let i = 0; i < count; i++) {
      const s = pick(suppliers), at = day(ri(8, 70)), code = 'RL-' + String(++n).padStart(6, '0'), ref = `INV-${ri(1000, 9999)}`;
      let left = it.stdLength; const cut = rnd() < 0.5 ? Math.round(it.stdLength * (0.1 + rnd() * 0.7) * 10) / 10 : 0;
      const _id = new mongoose.Types.ObjectId();
      moves.push({ kind: 'receipt', item: it._id, supplier: s._id, reel: _id, code, qty: it.stdLength, from: 0, to: it.stdLength, ref, at });
      if (cut) { left = +(left - cut).toFixed(1); moves.push({ kind: 'cut', item: it._id, reel: _id, code, qty: cut, from: it.stdLength, to: left, note: 'Door-edge branding job', at: day(ri(0, 7)) }); }
      reels.push({ _id, code, item: it._id, supplier: s._id, startLen: it.stdLength, leftLen: left, cost: it.buyPrice, ref, boughtOn: at });
    } }
  await Reel.insertMany(reels); await Movement.insertMany(moves); await Seq.create({ _id: 'reel', n });
  console.log(`Seeded ${made.length} items, ${suppliers.length} suppliers, ${reels.length} rolls.`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
