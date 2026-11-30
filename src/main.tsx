import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './fonts.css';
import './styles.css';
import App from './App';
import { Admin } from './components/Admin';
import { Policy } from './components/Policy';
import { initAnalytics } from './lib/analytics';

initAnalytics();
const q = new URLSearchParams(location.search);
const page = q.has('admin') ? <Admin /> : q.has('zasady') ? <Policy /> : <App />;
createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>);
