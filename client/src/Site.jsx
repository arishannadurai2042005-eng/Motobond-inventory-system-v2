import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from './api';
import { Msg } from './ui';

const families = [['Foam Mount', 'Double-sided foam for badges, trim and mouldings'], ['Acrylic Bond', 'High-strength acrylic for structural bonding'],
  ['Crepe Masking', 'Clean-removal masking for paint and branding lines'], ['Polyester Film', 'Heat-stable film for stickers and overlays'],
  ['Foil Shield', 'Reflective foil for heat shielding'], ['Vinyl Insulation', 'Flexible wrapping for looms and cables'],
  ['Cloth Utility', 'Tear-by-hand cloth for bundling and fixing'], ['Transfer Film', 'Adhesive transfer for graphics and decals'],
  ['Reflective Sheet', 'Retro-reflective tape for safety marking'], ['Surface Guard', 'Protective film for panels in transit']];
const industries = [['Tier 1 automotive suppliers', 'Badges, emblems and trim bonded across long production runs.'],
  ['Tier 2 component makers', 'Small batches and mixed widths, cut to the job.'],
  ['Vehicle branding and stickering', 'Door edges, bonnets, number plates and fleet livery.'],
  ['Two-wheelers and commercial vehicles', 'Heat- and weather-resistant tapes for exposed panels.']];
const caps = [['200+ tape types', 'Foams, films, foils and transfer tapes from 10 mm to 48 mm wide.'], ['Cut to length', 'We cut the metres you need and return the rest of the roll to stock.'],
  ['Roll-level traceability', 'Every roll has its own code, supplier and remaining length.'], ['Multi-supplier sourcing', 'The same tape can be sourced from more than one approved supplier.']];
const pages = { '/': ['Motobond Industries: Adhesive Tapes for Automotive Branding', ''], '/products': ['Tape Families | Motobond Industries', 'products'],
  '/industries': ['Industries We Serve | Motobond Industries', 'industries'], '/capabilities': ['Capabilities | Motobond Industries', 'capabilities'],
  '/contact': ['Contact and Enquiries | Motobond Industries', 'contact'] };

function Demo() {
  const [cut, setCut] = useState(35);
  return <div className="demo">
    <p className="dl">Try a cut on roll RL-000214</p>
    <div className="strip big"><i className="keep" style={{ width: (100 - cut) + '%' }} /><i className="cutpart" style={{ width: cut + '%' }} /></div>
    <input type="range" min="0" max="100" value={cut} onChange={e => setCut(+e.target.value)} aria-label="Length to cut in metres" />
    <p className="calc">{cut} m cut, <strong>{100 - cut} m</strong> stays on the same roll</p>
  </div>;
}

export default function Site() {
  const { pathname } = useLocation();
  const [f, setF] = useState({ name: '', email: '', company: '', message: '' }), [m, setM] = useState({});
  useEffect(() => { const [t, id] = pages[pathname] || pages['/']; document.title = t; id ? document.getElementById(id)?.scrollIntoView() : window.scrollTo(0, 0); }, [pathname]);
  const on = k => e => setF({ ...f, [k]: e.target.value });
  const send = async e => { e.preventDefault();
    try { await api.post('/enquiry', f); setM({ ok: 'Thank you. We will reply within one working day.' }); setF({ name: '', email: '', company: '', message: '' }); }
    catch (x) { setM({ e: x.message }); } };
  return <>
    <header className="top"><div className="w row"><Link to="/" className="brand">Motobond<span>Industries</span></Link>
      <nav aria-label="Main"><Link to="/products">Tape families</Link><Link to="/industries">Industries</Link><Link to="/capabilities">Capabilities</Link><Link to="/contact">Contact</Link></nav>
      <Link className="btn sm" to="/contact">Request a quote</Link></div></header>
    <main>
      <section className="hero"><div className="w split">
        <div><h1>Tape that knows how much of it is left.</h1>
          <p className="lead">Motobond Industries supplies adhesive tapes for automotive branding and stickering to Tier 1 and Tier 2 suppliers. Every roll is tracked from delivery to the last cut.</p>
          <div className="acts"><Link className="btn" to="/contact">Request a quote</Link><Link className="btn line" to="/products">Browse tape families</Link></div></div>
        <Demo /></div></section>
      <section className="sec" id="products"><div className="w"><h2>Ten tape families, 200+ tapes</h2>
        <dl className="specs">{families.map(([n, d]) => <div key={n}><dt>{n}</dt><dd>{d}</dd></div>)}</dl></div></section>
      <section className="sec tint" id="industries"><div className="w"><h2>Who we supply</h2>
        <dl className="specs wide">{industries.map(([n, d]) => <div key={n}><dt>{n}</dt><dd>{d}</dd></div>)}</dl></div></section>
      <section className="sec dark" id="capabilities"><div className="w"><h2>What we do well</h2>
        <div className="caps">{caps.map(([n, d]) => <div key={n}><h3>{n}</h3><p>{d}</p></div>)}</div></div></section>
      <section className="sec" id="contact"><div className="w split">
        <div><h2>Tell us what you need to bond</h2><p className="lead">Send the surface, width and quantity. We will recommend a tape and quote within one working day.</p>
          <p>info@motobondindustries.example<br />+91 00000 00000<br />Motobond Industries, Industrial Estate, India</p></div>
        <form className="panel" onSubmit={send}>
          <label className="fld"><span>Name</span><input required value={f.name} onChange={on('name')} /></label>
          <label className="fld"><span>Work email</span><input required type="email" value={f.email} onChange={on('email')} /></label>
          <label className="fld"><span>Company</span><input value={f.company} onChange={on('company')} /></label>
          <label className="fld"><span>What do you need?</span><textarea required rows="4" value={f.message} onChange={on('message')} /></label>
          <button className="btn">Send enquiry</button><Msg e={m.e} ok={m.ok} /></form></div></section>
    </main>
    <footer><div className="w row"><b>Motobond Industries</b>
      <nav aria-label="Footer"><Link to="/products">Tape families</Link><Link to="/industries">Industries</Link><Link to="/contact">Contact</Link><Link to="/employee">Employee console</Link><Link to="/admin">Admin console</Link></nav>
      <small>© {new Date().getFullYear()} Motobond Industries. All rights reserved.</small></div></footer></>;
}
