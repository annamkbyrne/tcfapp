import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import './styles/app.css';
import './features/landing/landing.css';
import { router } from './App.jsx';
import { registerSW } from './pwa/register.js';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);

// register.js also dispatches "fanm:sw-update"; UpdateToast listens for it. Nothing reloads by itself.
registerSW({ onUpdateReady() {} });
