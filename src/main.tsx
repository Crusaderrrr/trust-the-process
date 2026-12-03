import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import App from './App';
import AuthGate from './features/auth/AuthGate';
import './index.css';
import './keyboardInset';
import { applyBgMotion, applyTheme, getBgMotion, getTheme } from './themes';
import { lang } from './i18n';

applyTheme(getTheme()); // before the first render, so nothing flashes unstyled
applyBgMotion(getBgMotion());
document.documentElement.lang = lang;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <AuthGate>
        <App />
      </AuthGate>
    </HashRouter>
  </StrictMode>,
);
