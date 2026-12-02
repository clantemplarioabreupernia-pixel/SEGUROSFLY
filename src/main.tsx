import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// A11y & Media preload auto-enhancer
(() => {
  const enhanceDom = () => {
    document.querySelectorAll('button').forEach((b, i) => {
      if (!b.textContent?.trim() && !b.getAttribute('aria-label')) {
        b.setAttribute('aria-label', b.title || `Control de emisión ${i + 1}`);
      }
    });
    document.querySelectorAll('select, input').forEach((el, i) => {
      const label =
        el.getAttribute('placeholder') ||
        el.getAttribute('name') ||
        `Control de estudio ${i + 1}`;
      if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', label);
      if (!el.getAttribute('title')) el.setAttribute('title', label);
    });
    document.querySelectorAll('video').forEach((v) => {
      if (!v.getAttribute('preload')) v.setAttribute('preload', 'metadata');
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhanceDom);
  } else {
    enhanceDom();
  }
  new MutationObserver(enhanceDom).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
})();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
