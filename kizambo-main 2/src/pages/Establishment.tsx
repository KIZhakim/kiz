import { useState, useEffect, useRef } from 'react';
import { useData } from '@/context/DataContext';
import { db, uid, type Establishment as Est } from '@/lib/db';
import { Building2, Save, Check, Upload, Camera, Crop, ImageIcon } from 'lucide-react';
import ImageCropper from '@/components/ImageCropper';

export default function Establishment() {
  const { establishment, refreshEstablishment } = useData();
  const [form, setForm] = useState<Est | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [cropImage, setCropImage] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (establishment) {
      setForm(establishment);
    } else {
      setForm({
        id: '',
        name: 'Mon Établissement',
        logo_url: null,
        address: '',
        phone: '',
        school_year: '2025-2026',
        class_name: '',
        teacher_name: '',
        director_name: '',
        motto: '',
      });
    }
  }, [establishment]);

  async function handleSave() {
    if (!form) return;
    setSaving(true);
    if (form.id) {
      await db.establishment.update(form.id, {
        name: form.name,
        logo_url: form.logo_url,
        address: form.address,
        phone: form.phone,
        school_year: form.school_year,
        class_name: form.class_name,
        teacher_name: form.teacher_name,
        director_name: form.director_name,
        motto: form.motto,
      });
    } else {
      await db.establishment.add({
        id: uid(),
        name: form.name,
        logo_url: form.logo_url,
        address: form.address,
        phone: form.phone,
        school_year: form.school_year,
        class_name: form.class_name,
        teacher_name: form.teacher_name,
        director_name: form.director_name,
        motto: form.motto,
      });
    }
    await refreshEstablishment();
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  function handleImageSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !form) return;
    e.target.value = '';
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1200;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }
          else { w = Math.round(w * maxDim / h); h = maxDim; }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        setCropImage(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  if (!form) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-700" />
      </div>
    );
  }

  const fields: { key: keyof Est; label: string; placeholder: string }[] = [
    { key: 'name', label: 'Nom de l\'établissement', placeholder: 'Lycée de Kadiogo' },
    { key: 'address', label: 'Adresse', placeholder: 'Ouagadougou, Burkina Faso' },
    { key: 'phone', label: 'Téléphone', placeholder: '+226 70 00 00 00' },
    { key: 'school_year', label: 'Année scolaire', placeholder: '2025-2026' },
    { key: 'class_name', label: 'Classe', placeholder: 'CM2' },
    { key: 'teacher_name', label: 'Nom de l\'enseignant', placeholder: 'M. Ouédraogo' },
    { key: 'director_name', label: 'Directeur / Responsable', placeholder: 'M. Compaoré' },
    { key: 'motto', label: 'Devise / Appréciation', placeholder: 'Le travail et la discipline' },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {cropImage && (
        <ImageCropper
          imageSrc={cropImage}
          aspectRatio={1}
          maxWidth={300}
          onConfirm={(dataUrl) => { setForm({ ...form, logo_url: dataUrl }); setCropImage(null); }}
          onCancel={() => setCropImage(null)}
          onRetake={() => { setCropImage(null); cameraInputRef.current?.click(); }}
          title="Rogner le logo"
        />
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-red-700 to-red-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <Building2 className="w-6 h-6 text-yellow-400" />
            <h2 className="text-xl font-bold text-white">Paramètres de l'établissement</h2>
          </div>
        </div>

        {/* Logo upload */}
        <div className="p-6 border-b border-gray-100">
          <label className="block text-sm font-semibold text-gray-700 mb-3">Logo de l'établissement</label>
          <div className="flex items-center gap-4 flex-wrap">
            <div className="w-24 h-24 rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden bg-gray-50">
              {form.logo_url ? (
                <img src={form.logo_url} alt="Logo" className="w-full h-full object-contain" />
              ) : (
                <Building2 className="w-10 h-10 text-gray-300" />
              )}
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <button type="button" onClick={() => cameraInputRef.current?.click()} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-medium hover:bg-blue-100 transition-colors">
                  <Camera className="w-4 h-4" /> Photo
                </button>
                <button type="button" onClick={() => galleryInputRef.current?.click()} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 text-xs font-medium hover:bg-gray-200 transition-colors">
                  <ImageIcon className="w-4 h-4" /> Galerie
                </button>
              </div>
              {form.logo_url && (
                <div className="flex gap-2">
                  <button type="button" onClick={() => { if (form.logo_url) { setCropImage(form.logo_url); } }} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-yellow-50 text-yellow-700 text-xs font-medium hover:bg-yellow-100 transition-colors">
                    <Crop className="w-3.5 h-3.5" /> Rogner
                  </button>
                  <button type="button" onClick={() => setForm({ ...form, logo_url: null })} className="text-xs text-red-600 hover:underline">
                    Supprimer
                  </button>
                </div>
              )}
            </div>
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleImageSelected} className="hidden" />
            <input ref={galleryInputRef} type="file" accept="image/*" onChange={handleImageSelected} className="hidden" />
          </div>
        </div>

        {/* Form fields */}
        <div className="p-6 space-y-4">
          {fields.map((field) => (
            <div key={field.key}>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                {field.label}
              </label>
              <input
                type="text"
                value={(form[field.key] as string) || ''}
                onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                placeholder={field.placeholder}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none transition-all text-gray-800"
              />
            </div>
          ))}
        </div>

        {/* Save button */}
        <div className="px-6 pb-6">
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-red-700 to-red-800 text-white font-semibold hover:from-red-800 hover:to-red-900 transition-all shadow-md disabled:opacity-60"
          >
            {saving ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
            ) : saved ? (
              <>
                <Check className="w-5 h-5" />
                Enregistré !
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Enregistrer
              </>
            )}
          </button>
        </div>
      </div>

      {/* Preview */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
        <h3 className="font-bold text-gray-800 mb-4">Aperçu de l'en-tête</h3>
        <div className="text-center space-y-1 py-4 border-2 border-dashed border-gray-200 rounded-xl">
          <p className="text-xs font-bold text-gray-600">BURKINA FASO</p>
          <p className="text-xs italic text-gray-500">La patrie ou la mort, nous vaincrons !</p>
          {form.logo_url && (
            <img src={form.logo_url} alt="Logo" className="w-16 h-16 mx-auto object-contain my-2" />
          )}
          <p className="text-lg font-bold text-red-700">{form.name || 'Mon Établissement'}</p>
          <p className="text-sm text-gray-500">
            {[form.address, form.phone].filter(Boolean).join(' - ')}
          </p>
          <p className="text-sm text-gray-600">
            Année: {form.school_year} {form.class_name ? `- ${form.class_name}` : ''}
          </p>
        </div>
      </div>
    </div>
  );
}
