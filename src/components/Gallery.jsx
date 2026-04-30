import React, { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { ImageOff, Loader2 } from 'lucide-react';

export default function Gallery() {
  const [fotos, setFotos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setLoading(false);
      return;
    }

    fetchFotos();

    // Subscribe to real-time changes
    const channel = supabase
      .channel('public:fotos')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'fotos' }, (payload) => {
        setFotos((currentFotos) => [payload.new, ...currentFotos]);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchFotos = async () => {
    try {
      const { data, error } = await supabase
        .from('fotos')
        .select('*')
        .order('fecha_subida', { ascending: false });

      if (error) throw error;
      setFotos(data || []);
    } catch (error) {
      console.error('Error al cargar fotos:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
        <Loader2 className="loading-spinner" size={32} style={{ margin: '0 auto 1rem' }} />
        <p>Cargando galería...</p>
      </div>
    );
  }

  if (fotos.length === 0) {
    return (
      <div className="gallery-empty">
        <ImageOff size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
        <p>Aún no hay fotos. ¡Sé el primero en subir una!</p>
      </div>
    );
  }

  return (
    <div className="gallery">
      {fotos.map((foto) => (
        <div key={foto.id} className="gallery-item">
          <img 
            src={foto.url_imagen} 
            alt="Momento del evento" 
            className="gallery-image"
            loading="lazy"
          />
        </div>
      ))}
    </div>
  );
}
