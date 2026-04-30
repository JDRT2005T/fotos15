import React, { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { ImageOff, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'react-hot-toast';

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
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'fotos' }, (payload) => {
        setFotos((currentFotos) => currentFotos.filter(foto => foto.id !== payload.old.id));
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

  const handleDelete = async (foto) => {
    if (!window.confirm('¿Estás seguro de que quieres eliminar esta foto? Esta acción no se puede deshacer.')) {
      return;
    }

    const toastId = toast.loading('Eliminando foto...');

    try {
      // 1. Extraer el nombre del archivo de la URL
      const urlParts = foto.url_imagen.split('/');
      const fileName = urlParts[urlParts.length - 1];

      // 2. Eliminar de Storage
      const { error: storageError } = await supabase.storage
        .from('quinceanera-fotos')
        .remove([`public/${fileName}`]);

      if (storageError) {
        console.error('Error eliminando del storage:', storageError);
        // Continuamos de todos modos para intentar eliminarla de la base de datos
      }

      // 3. Eliminar de la base de datos
      const { error: dbError } = await supabase
        .from('fotos')
        .delete()
        .eq('id', foto.id);

      if (dbError) throw dbError;

      toast.success('Foto eliminada', { id: toastId });
    } catch (error) {
      console.error('Error al eliminar:', error);
      toast.error('Hubo un error al eliminar la foto', { id: toastId });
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
        <div key={foto.id} className="gallery-item" style={{ position: 'relative' }}>
          <img 
            src={foto.url_imagen} 
            alt="Momento del evento" 
            className="gallery-image"
            loading="lazy"
          />
          <button
            onClick={() => handleDelete(foto)}
            style={{
              position: 'absolute',
              top: '10px',
              right: '10px',
              backgroundColor: 'rgba(255, 0, 0, 0.8)',
              color: 'white',
              border: 'none',
              borderRadius: '50%',
              width: '36px',
              height: '36px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 2px 5px rgba(0,0,0,0.3)',
              transition: 'background-color 0.2s'
            }}
            title="Eliminar foto"
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 0, 0, 1)'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 0, 0, 0.8)'}
          >
            <Trash2 size={18} />
          </button>
        </div>
      ))}
    </div>
  );
}
