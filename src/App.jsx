import React from 'react';
import { Toaster } from 'react-hot-toast';
import UploadButton from './components/UploadButton';
import Gallery from './components/Gallery';
import { isSupabaseConfigured } from './lib/supabase';

function App() {
  const configured = isSupabaseConfigured();

  return (
    <div className="app-container">
      <Toaster position="top-center" />
      
      <header className="header">
        <h1>Mis 15 Años</h1>
        <p>¡Comparte tus fotos del evento con nosotros!</p>
      </header>

      {!configured && (
        <div style={{ backgroundColor: '#fee2e2', color: '#991b1b', padding: '1rem', borderRadius: '8px', marginBottom: '2rem', textAlign: 'center' }}>
          <strong>Atención:</strong> Falta configurar las variables de entorno de Supabase. Revisa el archivo <code>INSTRUCCIONES.md</code>.
        </div>
      )}

      <main>
        <UploadButton disabled={!configured} />
        <Gallery />
      </main>
    </div>
  );
}

export default App;
