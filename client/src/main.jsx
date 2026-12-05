import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ShopProvider } from './context/ShopContext';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ShopProvider>
          <App />
          <Toaster
            position="bottom-center"
            toastOptions={{
              style: { background: '#141414', color: '#f4f1ea', borderRadius: '999px', fontSize: '14px', padding: '10px 18px' },
              success: { iconTheme: { primary: '#d9f26a', secondary: '#141414' } },
              error: { iconTheme: { primary: '#e4572e', secondary: '#fff' } },
            }}
          />
        </ShopProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
