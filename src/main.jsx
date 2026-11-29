import {parsePathname} from '../lib/localePaths.js';
import {setSyncedLocale} from './utils/localeSync.js';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/styles.css';
import './styles/blog.css';
import './styles/mobile-carousel.css';
import './styles/widgets.css';
import './styles/site-lock.css';
import './styles/home-experience.css';
import './styles/translation.css';

setSyncedLocale(parsePathname(window.location.pathname).locale);
document.documentElement.setAttribute('data-theme', 'luxury');
try { localStorage.setItem('theme', 'luxury'); } catch { /* storage disabled */ }

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
