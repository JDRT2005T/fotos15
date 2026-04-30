import React, { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import UploadButton from './components/UploadButton';
import Gallery from './components/Gallery';
import { isSupabaseConfigured } from './lib/supabase';

function App() {
  const configured = isSupabaseConfigured();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    // Revisa si la URL tiene ?ver=galeria
    const params = new URLSearchParams(window.location.search);
    if (params.get('ver') === 'galeria') {
      setIsAdmin(true);
    }
  }, []);

  return (
    <div className="app-container">
      <Toaster position="top-center" />
      
      <header className="header">
        <h1>Mis 15 Años</h1>
        {isAdmin ? (
          <p>Galería privada del evento</p>
        ) : (
          <p>¡Comparte tus fotos del evento con nosotros!</p>
        )}
      </header>

      {!configured && (
        <div style={{ backgroundColor: '#fee2e2', color: '#991b1b', padding: '1rem', borderRadius: '8px', marginBottom: '2rem', textAlign: 'center' }}>
          <strong>Atención:</strong> Falta configurar las variables de entorno de Supabase. Revisa el archivo <code>INSTRUCCIONES.md</code>.
        </div>
      )}

      <main>
        {!isAdmin && <UploadButton disabled={!configured} />}
        
        {isAdmin && <Gallery />}
        
        {!isAdmin && (
          <div style={{ textAlign: 'center', marginTop: '3rem', color: 'var(--text-muted)' }}>
            <p>¡Gracias por acompañarnos en este día tan especial!</p>
            <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>Tus fotos se enviarán directamente a los organizadores.</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
