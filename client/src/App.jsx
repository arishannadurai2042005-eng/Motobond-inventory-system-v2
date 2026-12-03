import { Routes, Route } from 'react-router-dom';
import Site from './Site'; import Ops from './Ops';
export default function App() {
  return <Routes>
    <Route path="/employee/*" element={<Ops admin={false} />} />
    <Route path="/admin/*" element={<Ops admin />} />
    <Route path="*" element={<Site />} />
  </Routes>;
}
