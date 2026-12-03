import { useState, useEffect, useCallback } from 'react';
import { NavLink, Routes, Route, Navigate, Link } from 'react-router-dom';
import { api } from './api';
import { n2, rs, when, useFetch, Msg, Head, Field } from './ui';

const TABS = [['overview', 'Overview', 1], ['stock', 'Stock'], ['receive', 'Receive'], ['cut', 'Cut'], ['ledger', 'Ledger'], ['catalogue', 'Catalogue', 1], ['suppliers', 'Suppliers', 1]];
const KIND = { receipt: 'Received', cut: 'Cut', adjust: 'Adjusted', writeoff: 'Written off' };

export default function Ops({ admin }) {
  const role = admin ? 'admin' : 'employee', tabs = TABS.filter(t => admin || !t[2]);
  useEffect(() => { document.title = `${admin ? 'Admin' : 'Employee'} console | Motobond Industries`; }, [admin]);
  const V = { overview: <Overview />, stock: <Stock admin={admin} />, receive: <Receive />, cut: <Cut />, ledger: <Ledger admin={admin} />, catalogue: <Catalogue />, suppliers: <Suppliers /> };
  return <div className="ops">
    <header className="bar"><Link to="/" className="brand">Motobond<span>Industries</span></Link>
      <nav aria-label="Console">{tabs.map(t => <NavLink key={t[0]} to={`/${role}/${t[0]}`}>{t[1]}</NavLink>)}</nav>
      <Link className="swap" to={admin ? '/employee' : '/admin'}>{admin ? 'Employee' : 'Admin'} console</Link></header>
    <main className="w"><Routes>{tabs.map(t => <Route key={t[0]} path={t[0]} element={V[t[0]]} />)}
      <Route path="*" element={<Navigate to={`/${role}/${tabs[0][0]}`} replace />} /></Routes></main></div>;
}

function Overview() {
  const [d, , err] = useFetch('/overview');
  if (!d) return <><Head h="Overview" /><Msg e={err} /></>;
  const tiles = [['Items in catalogue', d.total, `${d.active} active`], ['Rolls on the shelf', n2(d.rolls)], ['Tape on hand', n2(d.metres) + ' m'], ['Stock value', rs(d.value)]];
  return <><Head h="Overview" p="Where the shelf stands right now." />
    <div className="tiles">{tiles.map(t => <div key={t[0]}><span>{t[0]}</span><b>{t[1]}</b>{t[2] && <small>{t[2]}</small>}</div>)}</div>
    <h2>Running low <span className="count">{d.low.length}</span></h2>
    {!d.low.length && <p className="none">Every item is above its minimum level.</p>}
    <ul className="list">{d.low.slice(0, 12).map(i => <li key={i._id} className="lowrow"><span><b>{i.name}</b><small>{i.sku}</small></span>
      <span>{n2(i.metres)} m on hand<small>minimum {n2(i.minLevel)} m</small></span></li>)}</ul>
    {d.low.length > 12 && <p className="none">Showing 12 of {d.low.length}. Filter Stock to see the rest.</p>}
    <h2>Latest movements</h2><MoveList rows={d.recent} /></>;
}

function MoveList({ rows, admin, del }) {
  if (!rows.length) return <p className="none">No movements recorded yet.</p>;
  return <ul className="list">{rows.map(r => <li key={r._id} className={'mv ' + r.kind}>
    <span className="kind">{KIND[r.kind]}</span>
    <span><b>{r.item?.name}</b><small>{r.item?.sku}, roll {r.code}</small></span>
    <span>{n2(Math.abs(r.qty))} m<small>{n2(r.from)} m before, {n2(r.to)} m after</small></span>
    <span>{when(r.at)}<small>{r.supplier?.name || r.note || ''}</small></span>
    {admin && <button className="link red" onClick={() => del(r)}>Delete</button>}</li>)}</ul>;
}

function Reels({ id, admin, done }) {
  const [r, load] = useFetch(`/items/${id}/reels`), [m, setM] = useState('');
  const run = async (path, body) => { try { await api.post(path, body); load(); done(); } catch (e) { setM(e.message); } };
  if (!r) return <p className="none">Loading rolls…</p>;
  return <div className="reels"><Msg e={m} />{!r.length && <p className="none">No rolls in stock. Use Receive to add some.</p>}
    {r.map(x => <div className="reel" key={x._id}>
      <div><b>{x.code}</b><span>{n2(x.leftLen)} of {n2(x.startLen)} m left</span><small>{x.supplier?.name || 'Supplier not recorded'}</small></div>
      <div className="strip"><i className="keep" style={{ width: (x.leftLen / x.startLen * 100) + '%' }} /></div>
      {admin && <div className="acts">
        <button className="link" onClick={() => { const v = prompt('Correct remaining length in metres', x.leftLen); if (v !== null) run('/adjust', { reel: x._id, to: v }); }}>Correct length</button>
        <button className="link red" onClick={() => { if (confirm(`Write off ${x.code} as damaged? It leaves available stock.`)) run('/writeoff', { reel: x._id }); }}>Write off</button></div>}
    </div>)}</div>;
}

function Stock({ admin }) {
  const [q, setQ] = useState(''), [fam, setFam] = useState(''), [open, setOpen] = useState(null), [fams] = useFetch('/families');
  const [items, load, err] = useFetch(`/items?live=1&q=${encodeURIComponent(q)}&family=${encodeURIComponent(fam)}`);
  return <><Head h="Stock" p="Search by name or SKU. Open an item to see each roll and what is left on it." />
    <div className="tools"><input type="search" placeholder="Search name or SKU" value={q} onChange={e => setQ(e.target.value)} aria-label="Search stock" />
      <select value={fam} onChange={e => setFam(e.target.value)} aria-label="Filter by tape family"><option value="">All families</option>{fams?.map(f => <option key={f}>{f}</option>)}</select></div>
    <Msg e={err} />
    <div className="stock">{items?.map(i => { const scale = Math.max(i.minLevel * 2, i.metres, 1);
      return <div key={i._id} className={'srow' + (i.low ? ' low' : '')}>
        <div className="nm"><b>{i.name}</b><small>{i.sku}</small><small>{i.family}</small></div>
        <div className="lvl" title={`Minimum ${n2(i.minLevel)} m`}><div className="strip"><i className="keep" style={{ width: (i.metres / scale * 100) + '%' }} /><u style={{ left: (i.minLevel / scale * 100) + '%' }} /></div>
          {i.low && <small className="flag">Below minimum of {n2(i.minLevel)} m</small>}</div>
        <div className="num"><b>{n2(i.metres)} m</b><small>{i.rolls} {i.rolls === 1 ? 'roll' : 'rolls'}</small></div>
        <button className="link" onClick={() => setOpen(open === i._id ? null : i._id)}>{open === i._id ? 'Hide rolls' : 'Show rolls'}</button>
        {open === i._id && <div className="full"><Reels id={i._id} admin={admin} done={load} /></div>}</div>; })}</div>
    {items && !items.length && <p className="none">No items match. Try a shorter search.</p>}</>;
}

function Receive() {
  const [items] = useFetch('/items?live=1'), [sup] = useFetch('/suppliers');
  const blank = { item: '', supplier: '', count: '', length: '', cost: '', ref: '', date: new Date().toISOString().slice(0, 10) };
  const [f, setF] = useState(blank), [m, setM] = useState({}), on = k => e => setF({ ...f, [k]: e.target.value });
  const pick = e => { const i = items.find(x => x._id === e.target.value); setF({ ...f, item: e.target.value, length: i?.stdLength || '', cost: i?.buyPrice || '' }); };
  const go = async e => { e.preventDefault();
    try { const r = await api.post('/receive', f); setM({ ok: `Added ${r.codes.length} roll${r.codes.length > 1 ? 's' : ''}: ${r.codes[0]}${r.codes.length > 1 ? ' to ' + r.codes.at(-1) : ''}.` }); setF(blank); }
    catch (x) { setM({ e: x.message }); } };
  return <><Head h="Receive stock" p="Each roll that arrives gets its own code and is tracked from there." />
    <form className="panel two" onSubmit={go}>
      <Field l="Item"><select required value={f.item} onChange={pick}><option value="">Choose an item</option>{items?.map(i => <option key={i._id} value={i._id}>{i.name} ({i.sku})</option>)}</select></Field>
      <Field l="Supplier"><select required value={f.supplier} onChange={on('supplier')}><option value="">Choose a supplier</option>{sup?.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select></Field>
      <Field l="Rolls received"><input required type="number" min="1" step="1" value={f.count} onChange={on('count')} /></Field>
      <Field l="Length per roll (m)"><input required type="number" min="0.1" step="any" value={f.length} onChange={on('length')} /></Field>
      <Field l="Cost per roll (₹)"><input type="number" min="0" step="any" value={f.cost} onChange={on('cost')} /></Field>
      <Field l="Invoice or PO number"><input value={f.ref} onChange={on('ref')} /></Field>
      <Field l="Purchase date"><input type="date" value={f.date} onChange={on('date')} /></Field>
      <div className="full"><button className="btn">Add to stock</button><Msg e={m.e} ok={m.ok} /></div></form></>;
}

function Cut() {
  const [items, loadItems] = useFetch('/items?live=1'), [iid, setI] = useState(''), [reels, setReels] = useState([]), [rid, setR] = useState('');
  const [len, setLen] = useState(''), [note, setNote] = useState(''), [m, setM] = useState({});
  const pull = useCallback(() => iid ? api.get(`/items/${iid}/reels`).then(setReels) : setReels([]), [iid]);
  useEffect(() => { setR(''); pull(); }, [pull]);
  const reel = reels.find(x => x._id === rid), want = Number(len) || 0, left = reel ? Math.round((reel.leftLen - want) * 1000) / 1000 : 0, over = reel && want > reel.leftLen;
  const go = async e => { e.preventDefault();
    try { const x = await api.post('/cut', { reel: rid, qty: len, note }); setM({ ok: `Cut ${n2(len)} m from ${x.code}. ${n2(x.leftLen)} m stays on the roll.` });
      setLen(''); setNote(''); if (x.state !== 'live') setR(''); pull(); loadItems(); } catch (x) { setM({ e: x.message }); } };
  return <><Head h="Cut tape" p="Choose the item, choose the roll, enter the length. The rest of the roll stays on the shelf." />
    <form className="panel" onSubmit={go}>
      <Field l="Item"><select required value={iid} onChange={e => setI(e.target.value)}><option value="">Choose an item</option>
        {items?.filter(i => i.rolls > 0).map(i => <option key={i._id} value={i._id}>{i.name} ({n2(i.metres)} m)</option>)}</select></Field>
      {iid && <div className="pick" role="radiogroup" aria-label="Rolls">{reels.map(x => <button type="button" key={x._id} role="radio" aria-checked={rid === x._id}
        className={rid === x._id ? 'on' : ''} onClick={() => setR(x._id)}><b>{x.code}</b><span>{n2(x.leftLen)} m left</span></button>)}</div>}
      <Field l="Length to cut (m)"><input required type="number" min="0.01" step="any" value={len} onChange={e => setLen(e.target.value)} disabled={!reel} /></Field>
      <Field l="Job or note"><input value={note} onChange={e => setNote(e.target.value)} placeholder="For example: door-edge branding, line 3" /></Field>
      {reel && want > 0 && <div className="preview"><div className="strip big"><i className="keep" style={{ width: Math.max(0, left) / reel.startLen * 100 + '%' }} />
        <i className="cutpart" style={{ width: Math.min(want, reel.leftLen) / reel.startLen * 100 + '%' }} /></div>
        <p>{n2(reel.leftLen)} m minus {n2(want)} m = <b className={over ? 'redtxt' : ''}>{over ? 'not enough tape on this roll' : n2(left) + ' m left'}</b></p></div>}
      <button className="btn" disabled={!reel || over || !(want > 0)}>Record cut</button><Msg e={m.e} ok={m.ok} /></form></>;
}

function Ledger({ admin }) {
  const [kind, setK] = useState(''), [q, setQ] = useState(''), [rows, load, err] = useFetch(`/movements?kind=${kind}&q=${encodeURIComponent(q)}`);
  const del = async r => { if (!confirm('Delete this ledger entry? Roll lengths do not change.')) return; try { await api.del('/movements/' + r._id); load(); } catch (e) { alert(e.message); } };
  return <><Head h="Ledger" p="Every receipt, cut, correction and write-off, newest first." />
    <div className="tools"><input type="search" placeholder="Search item, SKU or roll code" value={q} onChange={e => setQ(e.target.value)} aria-label="Search ledger" />
      <select value={kind} onChange={e => setK(e.target.value)} aria-label="Filter by type"><option value="">All movements</option>
        <option value="receipt">Stock received</option><option value="cut">Stock consumed</option><option value="adjust">Corrections</option><option value="writeoff">Write-offs</option></select></div>
    <Msg e={err} />{rows && <MoveList rows={rows} admin={admin} del={del} />}</>;
}

const IF = [['name', 'Name'], ['sku', 'SKU'], ['family', 'Tape family'], ['brand', 'Brand or manufacturer'], ['width', 'Width (mm)', 1], ['thickness', 'Thickness (mm)', 1],
  ['stdLength', 'Standard roll length (m)', 1], ['buyPrice', 'Buy price per roll (₹)', 1], ['sellPrice', 'Sell price per roll (₹)', 1], ['minLevel', 'Minimum stock (m)', 1]];
function Catalogue() {
  const [q, setQ] = useState(''), [list, load, err] = useFetch(`/items?q=${encodeURIComponent(q)}`), [f, setF] = useState(null), [m, setM] = useState('');
  const save = async e => { e.preventDefault(); try { f._id ? await api.put('/items/' + f._id, f) : await api.post('/items', f); setF(null); setM(''); load(); } catch (x) { setM(x.message); } };
  const flip = async i => { try { await api.patch(`/items/${i._id}/toggle`); load(); } catch (x) { setM(x.message); } };
  return <><Head h="Catalogue" p="Add, edit or deactivate tapes. Deactivated items keep their history but leave the stock screens." />
    <div className="tools"><input type="search" placeholder="Search name or SKU" value={q} onChange={e => setQ(e.target.value)} aria-label="Search catalogue" />
      <button className="btn" onClick={() => { setM(''); setF({}); }}>Add item</button></div><Msg e={err || m} />
    {f && <form className="panel two" onSubmit={save}>{IF.map(([k, l, num]) => <Field key={k} l={l}><input type={num ? 'number' : 'text'} step="any" min={num ? 0 : undefined}
      required={['name', 'sku', 'family', 'stdLength'].includes(k)} value={f[k] ?? ''} onChange={e => setF({ ...f, [k]: e.target.value })} /></Field>)}
      <div className="full acts"><button className="btn">Save item</button><button type="button" className="btn line" onClick={() => setF(null)}>Cancel</button></div></form>}
    <ul className="list">{list?.map(i => <li key={i._id} className={'cat' + (i.active ? '' : ' off')}>
      <span><b>{i.name}</b><small>{i.sku}, {i.family}, {i.brand}</small></span>
      <span>{i.width} mm wide, {i.thickness} mm thick<small>{n2(i.stdLength)} m roll, minimum {n2(i.minLevel)} m</small></span>
      <span>Buy {rs(i.buyPrice)}<small>Sell {rs(i.sellPrice)}</small></span>
      <span className="acts"><button className="link" onClick={() => { setM(''); setF(i); window.scrollTo(0, 0); }}>Edit</button>
        <button className="link" onClick={() => flip(i)}>{i.active ? 'Deactivate' : 'Activate'}</button></span></li>)}</ul></>;
}

const SF = [['name', 'Supplier name'], ['contact', 'Contact person'], ['phone', 'Phone'], ['email', 'Email'], ['city', 'City']];
function Suppliers() {
  const [list, load, err] = useFetch('/suppliers'), [f, setF] = useState(null), [m, setM] = useState(''), [open, setOpen] = useState(null), [hist, setHist] = useState([]);
  const save = async e => { e.preventDefault(); try { f._id ? await api.put('/suppliers/' + f._id, f) : await api.post('/suppliers', f); setF(null); setM(''); load(); } catch (x) { setM(x.message); } };
  const view = async s => { if (open === s._id) return setOpen(null); setHist(await api.get(`/suppliers/${s._id}/history`)); setOpen(s._id); };
  const products = [...new Set(hist.map(h => h.item?.name))];
  return <><Head h="Suppliers" p="Contact details, purchase history and the tapes each supplier has delivered." />
    <div className="tools"><button className="btn" onClick={() => { setM(''); setF({}); }}>Add supplier</button></div><Msg e={err || m} />
    {f && <form className="panel two" onSubmit={save}>{SF.map(([k, l]) => <Field key={k} l={l}><input required={k === 'name'} type={k === 'email' ? 'email' : 'text'} value={f[k] ?? ''} onChange={e => setF({ ...f, [k]: e.target.value })} /></Field>)}
      <div className="full acts"><button className="btn">Save supplier</button><button type="button" className="btn line" onClick={() => setF(null)}>Cancel</button></div></form>}
    <ul className="list">{list?.map(s => <li key={s._id} className="sup">
      <span><b>{s.name}</b><small>{s.city}</small></span><span>{s.contact}<small>{s.phone}</small></span><span>{s.email}</span>
      <span className="acts"><button className="link" onClick={() => setF(s)}>Edit</button><button className="link" onClick={() => view(s)}>{open === s._id ? 'Hide purchases' : 'Purchases'}</button></span>
      {open === s._id && <div className="full"><p><b>Tapes delivered:</b> {products.length ? products.join(', ') : 'none yet'}</p>
        {hist.map(h => <p key={h._id} className="hline">{when(h.at)}: {h.item?.name}, roll {h.code}, {n2(h.qty)} m{h.ref ? `, ${h.ref}` : ''}</p>)}</div>}</li>)}</ul></>;
}
