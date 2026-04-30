import React, { useRef, useState, useEffect } from 'react';
import { Camera, Loader2, Send, X, Image as ImageIcon } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { supabase } from '../lib/supabase';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export default function UploadButton({ disabled }) {
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  // Limpiar la URL de previsualización cuando el componente se desmonte o cambie el archivo
  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Reset input so the same file can be selected again if needed
    event.target.value = '';

    // Validations
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      toast.error('Solo se permiten imágenes JPG o PNG.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      toast.error('La imagen es muy pesada. El máximo es 5MB.');
      return;
    }

    setSelectedFile(file);
  };

  const handleCancel = () => {
    setSelectedFile(null);
  };

  const uploadPhoto = async () => {
    if (!selectedFile) return;
    
    setIsUploading(true);
    const toastId = toast.loading('Subiendo foto...');

    try {
      // 1. Generate unique file name
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
      const filePath = `public/${fileName}`;

      // 2. Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('quinceanera-fotos')
        .upload(filePath, selectedFile);

      if (uploadError) throw uploadError;

      // 3. Get Public URL
      const { data: { publicUrl } } = supabase.storage
        .from('quinceanera-fotos')
        .getPublicUrl(filePath);

      // 4. Save to Database
      const { error: dbError } = await supabase
        .from('fotos')
        .insert([{ url_imagen: publicUrl }]);

      if (dbError) throw dbError;

      toast.success('¡Foto enviada con éxito!', { id: toastId });
      setSelectedFile(null); // Limpiar después de subir
    } catch (error) {
      console.error('Error uploading:', error);
      toast.error('Hubo un error al subir la foto.', { id: toastId });
    } finally {
      setIsUploading(false);
    }
  };

  if (selectedFile) {
    return (
      <div className="preview-container" style={{ textAlign: 'center', maxWidth: '400px', margin: '0 auto 2rem' }}>
        <h3 style={{ marginBottom: '1rem', color: 'var(--primary-color)' }}>¿Enviar esta foto?</h3>
        
        <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 15px rgba(0,0,0,0.1)', marginBottom: '1.5rem' }}>
          {previewUrl && (
            <img 
              src={previewUrl} 
              alt="Vista previa" 
              style={{ width: '100%', display: 'block', maxHeight: '60vh', objectFit: 'contain', backgroundColor: '#000' }} 
            />
          )}
        </div>

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <button 
            onClick={handleCancel}
            disabled={isUploading}
            style={{ padding: '0.8rem 1.5rem', borderRadius: '50px', border: '1px solid #ccc', backgroundColor: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '500' }}
          >
            <X size={20} />
            Elegir otra
          </button>
          
          <button 
            onClick={uploadPhoto}
            disabled={isUploading}
            style={{ padding: '0.8rem 1.5rem', borderRadius: '50px', border: 'none', backgroundColor: 'var(--primary-color)', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '500', boxShadow: '0 4px 10px rgba(212, 175, 55, 0.3)' }}
          >
            {isUploading ? <Loader2 className="loading-spinner" size={20} /> : <Send size={20} />}
            {isUploading ? 'Enviando...' : 'Sí, enviar'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="upload-container">
      <input
        type="file"
        accept="image/jpeg, image/png"
        ref={fileInputRef}
        onChange={handleFileChange}
        style={{ display: 'none' }}
        disabled={isUploading || disabled}
      />
      <button 
        className="upload-button" 
        onClick={handleButtonClick}
        disabled={isUploading || disabled}
      >
        <ImageIcon size={24} />
        Seleccionar Foto
      </button>
    </div>
  );
}
