import { useState, useEffect, useCallback } from 'react';
import { api } from './api';
export const n2 = v => Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const rs = v => '₹' + n2(v);
export const when = d => new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
export function useFetch(path) {
  const [d, setD] = useState(null), [e, setE] = useState('');
  const load = useCallback(() => api.get(path).then(x => { setD(x); setE(''); }).catch(x => setE(x.message)), [path]);
  useEffect(() => { load(); }, [load]);
  return [d, load, e];
}
export const Msg = ({ e, ok }) => (e || ok) ? <p className={'msg ' + (e ? 'bad' : 'good')} role="status">{e || ok}</p> : null;
export const Head = ({ h, p }) => <header className="head"><h1>{h}</h1>{p && <p>{p}</p>}</header>;
export const Field = ({ l, children }) => <label className="fld"><span>{l}</span>{children}</label>;
