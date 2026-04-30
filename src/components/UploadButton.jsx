import React, { useRef, useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { supabase } from '../lib/supabase';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export default function UploadButton({ disabled }) {
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event) => {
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

    await uploadPhoto(file);
  };

  const uploadPhoto = async (file) => {
    setIsUploading(true);
    const toastId = toast.loading('Subiendo foto...');

    try {
      // 1. Generate unique file name
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
      const filePath = `public/${fileName}`;

      // 2. Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('quinceanera-fotos')
        .upload(filePath, file);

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

      toast.success('¡Foto subida con éxito!', { id: toastId });
    } catch (error) {
      console.error('Error uploading:', error);
      toast.error('Hubo un error al subir la foto.', { id: toastId });
    } finally {
      setIsUploading(false);
    }
  };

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
        {isUploading ? (
          <Loader2 className="loading-spinner" size={24} />
        ) : (
          <Camera size={24} />
        )}
        {isUploading ? 'Subiendo...' : 'Subir Foto'}
      </button>
    </div>
  );
}
