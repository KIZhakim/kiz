import { useState, useRef } from 'react';
import { useData } from '@/context/DataContext';
import { db, uid, type Student } from '@/lib/db';
import { Users, Plus, Trash2, UserPlus, Search, Pencil, X, Calendar, MapPin, FileText, User, Printer, Camera, Crop, ImageIcon } from 'lucide-react';
import ImageCropper from '@/components/ImageCropper';

type EditingState = {
  id: string;
  first_name: string;
  last_name: string;
  matricule: string;
  sex: string;
  birth_date: string;
  birth_place: string;
  observation: string;
  photo_url: string | null;
} | null;

export default function Students() {
  const { students, refreshStudents } = useData();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<EditingState>(null);
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [matricule, setMatricule] = useState('');
  const [sex, setSex] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [birthPlace, setBirthPlace] = useState('');
  const [observation, setObservation] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  const [cropImage, setCropImage] = useState<string | null>(null);
  const [cropContext, setCropContext] = useState<'add' | 'edit'>('add');
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const editCameraRef = useRef<HTMLInputElement>(null);
  const editGalleryRef = useRef<HTMLInputElement>(null);

  function resetForm() {
    setFirstName('');
    setLastName('');
    setMatricule('');
    setSex('');
    setBirthDate('');
    setBirthPlace('');
    setObservation('');
    setPhotoUrl(null);
  }

  function handleImageSelected(e: React.ChangeEvent<HTMLInputElement>, context: 'add' | 'edit') {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1600;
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
        setCropContext(context);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  function handleCropConfirm(dataUrl: string) {
    if (cropContext === 'add') {
      setPhotoUrl(dataUrl);
    } else {
      setEditing((prev) => prev ? { ...prev, photo_url: dataUrl } : prev);
    }
    setCropImage(null);
  }

  async function addStudent() {
    if (!firstName.trim() || !lastName.trim()) return;
    setAdding(true);
    await db.students.add({
      id: uid(),
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      matricule: matricule.trim() || null,
      order_number: null,
      sex: sex || null,
      birth_date: birthDate || null,
      birth_place: birthPlace.trim() || null,
      observation: observation.trim() || null,
      photo_url: photoUrl,
    });
    resetForm();
    setShowForm(false);
    await refreshStudents();
    setAdding(false);
  }

  async function deleteStudent(id: string) {
    await db.students.delete(id);
    await refreshStudents();
  }

  function startEdit(s: Student) {
    setEditing({
      id: s.id,
      first_name: s.first_name,
      last_name: s.last_name,
      matricule: s.matricule || '',
      sex: s.sex || '',
      birth_date: s.birth_date || '',
      birth_place: s.birth_place || '',
      observation: s.observation || '',
      photo_url: s.photo_url || null,
    });
  }

  async function saveEdit() {
    if (!editing || !editing.first_name.trim() || !editing.last_name.trim()) return;
    setSaving(true);
    await db.students.update(editing.id, {
      first_name: editing.first_name.trim(),
      last_name: editing.last_name.trim(),
      matricule: editing.matricule.trim() || null,
      sex: editing.sex || null,
      birth_date: editing.birth_date || null,
      birth_place: editing.birth_place.trim() || null,
      observation: editing.observation.trim() || null,
      photo_url: editing.photo_url,
    });
    setEditing(null);
    await refreshStudents();
    setSaving(false);
  }

  const sorted = [...students].sort((a, b) =>
    a.last_name.localeCompare(b.last_name, 'fr') || a.first_name.localeCompare(b.first_name, 'fr'),
  );

  const filtered = sorted.filter((s) => {
    const q = search.toLowerCase();
    return (
      s.last_name.toLowerCase().includes(q) ||
      s.first_name.toLowerCase().includes(q) ||
      (s.matricule || '').toLowerCase().includes(q)
    );
  });

  const maleCount = students.filter((s) => s.sex === 'M').length;
  const femaleCount = students.filter((s) => s.sex === 'F').length;

  function printList() {
    const printWin = window.open('', '_blank', 'width=900,height=700');
    if (!printWin) return;
    const rows = sorted.map((s, i) => {
      const femaleStyle = s.sex === 'F' ? ' style="color:#dc2626;font-weight:600"' : '';
      return `
      <tr>
        <td style="text-align:center">${i + 1}</td>
        <td>${s.matricule || ''}</td>
        <td${femaleStyle}>${s.last_name}</td>
        <td${femaleStyle}>${s.first_name}</td>
        <td style="text-align:center;${s.sex === 'F' ? 'color:#dc2626;font-weight:600;' : ''}">${s.sex === 'M' ? 'M' : s.sex === 'F' ? 'F' : ''}</td>
        <td>${s.birth_date || ''}</td>
        <td style="text-align:center">${s.birth_place || ''}</td>
        <td>${s.observation || ''}</td>
      </tr>`;
    }).join('');
    printWin.document.write(`<!DOCTYPE html><html><head><title>Liste des élèves</title>
      <style>
        *{font-family:Arial,sans-serif;box-sizing:border-box}
        body{margin:24px;color:#1f2937}
        h1{text-align:center;font-size:20px;margin-bottom:4px}
        .meta{text-align:center;color:#6b7280;font-size:13px;margin-bottom:20px}
        table{width:100%;border-collapse:collapse;font-size:13px}
        th{background:#7f1d1d;color:#fff;padding:8px 10px;text-align:left;font-size:11px;text-transform:uppercase}
        td{padding:6px 10px;border-bottom:1px solid #e5e7eb}
        tr:nth-child(even){background:#f9fafb}
        .footer{margin-top:16px;text-align:center;color:#9ca3af;font-size:11px}
      </style></head><body>
      <h1>Liste des élèves</h1>
      <p class="meta">Tri par ordre alphabétique - ${sorted.length} élève(s) - ${maleCount} garçon(s), ${femaleCount} fille(s)</p>
      <table>
        <thead><tr>
          <th style="text-align:center">#</th><th>Matricule</th><th>Nom</th><th>Prénom</th>
          <th style="text-align:center">Sexe</th><th>Naissance</th><th style="text-align:center">Né à</th><th>Observations</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p class="footer">SOLLE - Gestion scolaire</p>
      <script>window.onload=function(){window.print()}</script>
      </body></html>`);
    printWin.document.close();
  }

  function PhotoPicker({ photo, context, onCrop }: { photo: string | null; context: 'add' | 'edit'; onCrop: () => void }) {
    const camRef = context === 'add' ? cameraInputRef : editCameraRef;
    const galRef = context === 'add' ? galleryInputRef : editGalleryRef;
    return (
      <div className="flex items-center gap-3">
        <div className="w-20 h-24 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden bg-gray-50 flex-shrink-0">
          {photo ? (
            <img src={photo} alt="Photo" className="w-full h-full object-cover" />
          ) : (
            <User className="w-8 h-8 text-gray-300" />
          )}
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <button type="button" onClick={() => camRef.current?.click()} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-medium hover:bg-blue-100 transition-colors">
              <Camera className="w-4 h-4" /> Photo
            </button>
            <button type="button" onClick={() => galRef.current?.click()} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 text-xs font-medium hover:bg-gray-200 transition-colors">
              <ImageIcon className="w-4 h-4" /> Galerie
            </button>
          </div>
          {photo && (
            <button type="button" onClick={onCrop} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-yellow-50 text-yellow-700 text-xs font-medium hover:bg-yellow-100 transition-colors w-fit">
              <Crop className="w-3.5 h-3.5" /> Rogner
            </button>
          )}
          <input ref={camRef} type="file" accept="image/*" capture="environment" onChange={(e) => handleImageSelected(e, context)} className="hidden" />
          <input ref={galRef} type="file" accept="image/*" onChange={(e) => handleImageSelected(e, context)} className="hidden" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-4 sm:space-y-6">
      {cropImage && (
        <ImageCropper
          imageSrc={cropImage}
          aspectRatio={3 / 4}
          maxWidth={400}
          onConfirm={handleCropConfirm}
          onCancel={() => setCropImage(null)}
          onRetake={() => { setCropImage(null); if (cropContext === 'add') cameraInputRef.current?.click(); else editCameraRef.current?.click(); }}
          title="Rogner la photo de l'élève"
        />
      )}

      {/* Header bar */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <Users className="w-5 h-5 text-red-700" />
              Élèves ({students.length})
            </h3>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="w-full sm:w-auto pl-9 pr-4 py-2 rounded-lg border border-gray-300 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none text-sm"
              />
            </div>
            <button
              onClick={() => { setShowForm(!showForm); setEditing(null); }}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-700 text-white font-semibold hover:bg-red-800 transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              Ajouter
            </button>
            <button
              onClick={printList}
              disabled={sorted.length === 0}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-gray-700 text-white font-semibold hover:bg-gray-800 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Imprimer la liste
            </button>
          </div>
        </div>

        {/* Inline add form */}
        {showForm && (
          <div className="mt-4 p-4 rounded-xl bg-gray-50 border border-gray-200">
            <div className="mb-4">
              <label className="block text-xs font-medium text-gray-500 mb-2">Photo de l'élève</label>
              <PhotoPicker photo={photoUrl} context="add" onCrop={() => { if (photoUrl) { setCropImage(photoUrl); setCropContext('add'); } }} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <FormField label="Matricule" example="001A">
                <input type="text" value={matricule} onChange={(e) => setMatricule(e.target.value)} placeholder="001A" className="form-input" />
              </FormField>
              <FormField label="Nom" required>
                <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Nom" className="form-input" />
              </FormField>
              <FormField label="Prénom" required>
                <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Prénom" className="form-input" />
              </FormField>
              <FormField label="Sexe">
                <select value={sex} onChange={(e) => setSex(e.target.value)} className="form-input bg-white">
                  <option value="">--</option>
                  <option value="M">Masculin</option>
                  <option value="F">Féminin</option>
                </select>
              </FormField>
              <FormField label="Date de naissance" example="20/09/2026">
                <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="form-input" />
              </FormField>
              <FormField label="Né à" example="Ouagadougou">
                <input type="text" value={birthPlace} onChange={(e) => setBirthPlace(e.target.value)} placeholder="ex: Ouagadougou" className="form-input" />
              </FormField>
              <div className="sm:col-span-2 lg:col-span-3">
                <FormField label="Observations" example="Bon">
                  <input type="text" value={observation} onChange={(e) => setObservation(e.target.value)} placeholder="ex: Bon" className="form-input" />
                </FormField>
              </div>
            </div>
            <div className="flex gap-3 mt-3">
              <button
                onClick={addStudent}
                disabled={adding || !firstName.trim() || !lastName.trim()}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {adding ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /> : <Plus className="w-4 h-4" />}
                Enregistrer
              </button>
              <button onClick={() => { setShowForm(false); resetForm(); }} className="px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-200 font-medium">
                Annuler
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Gender summary */}
      {students.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 flex items-center gap-3">
            <div className="p-2 sm:p-2.5 rounded-lg bg-blue-100 text-blue-700">
              <User className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-black text-gray-800">{maleCount}</p>
              <p className="text-xs text-gray-500">Garçons</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 flex items-center gap-3">
            <div className="p-2 sm:p-2.5 rounded-lg bg-pink-100 text-pink-700">
              <User className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-black text-gray-800">{femaleCount}</p>
              <p className="text-xs text-gray-500">Filles</p>
            </div>
          </div>
        </div>
      )}

      {/* Student list - desktop table */}
      <div className="hidden md:block bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>{students.length === 0 ? 'Aucun élève inscrit.' : 'Aucun résultat.'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Photo</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">#</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Matricule</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Nom</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Prénom</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Sexe</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Naissance</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Né à</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Obs.</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((student, idx) => (
                  <tr key={student.id} className="hover:bg-gray-50 transition-colors group">
                    <td className="px-4 py-2">
                      {student.photo_url ? (
                        <img src={student.photo_url} alt="" className="w-10 h-12 rounded object-cover" />
                      ) : (
                        <div className="w-10 h-12 rounded bg-gray-100 flex items-center justify-center">
                          <User className="w-5 h-5 text-gray-300" />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="w-7 h-7 inline-flex items-center justify-center rounded-full bg-red-100 text-red-700 text-xs font-bold">
                        {idx + 1}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-sm">{student.matricule || '-'}</td>
                    <td className={`px-4 py-3 font-medium ${student.sex === 'F' ? 'text-red-600' : 'text-gray-800'}`}>{student.last_name}</td>
                    <td className={`px-4 py-3 ${student.sex === 'F' ? 'text-red-600' : 'text-gray-600'}`}>{student.first_name}</td>
                    <td className="px-4 py-3">
                      {student.sex === 'M' ? (
                        <span className="text-blue-700 font-medium text-sm">M</span>
                      ) : student.sex === 'F' ? (
                        <span className="text-pink-700 font-medium text-sm">F</span>
                      ) : (
                        <span className="text-gray-400 text-sm">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-sm">{student.birth_date || '-'}</td>
                    <td className="px-4 py-3 text-gray-500 text-sm">{student.birth_place || '-'}</td>
                    <td className="px-4 py-3 text-gray-500 text-sm max-w-[120px] truncate" title={student.observation || ''}>{student.observation || '-'}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => startEdit(student)}
                        className="p-2 rounded-lg text-blue-500 hover:bg-blue-50 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteStudent(student.id)}
                        className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Student list - mobile cards */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-gray-400 bg-white rounded-2xl border border-gray-200">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>{students.length === 0 ? 'Aucun élève inscrit.' : 'Aucun résultat.'}</p>
          </div>
        ) : (
          filtered.map((student, idx) => (
            <div key={student.id} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {student.photo_url ? (
                    <img src={student.photo_url} alt="" className="w-10 h-12 rounded object-cover flex-shrink-0" />
                  ) : (
                    <div className="w-10 h-12 rounded bg-gray-100 flex items-center justify-center flex-shrink-0">
                      <User className="w-5 h-5 text-gray-300" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className={`font-medium truncate ${student.sex === 'F' ? 'text-red-600' : 'text-gray-800'}`}>{student.last_name} {student.first_name}</p>
                    <p className="text-xs text-gray-400">{student.matricule || 'Pas de matricule'}</p>
                  </div>
                </div>
                <div className="flex flex-shrink-0 gap-1">
                  <button onClick={() => startEdit(student)} className="p-2 rounded-lg text-blue-500 hover:bg-blue-50">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => deleteStudent(student.id)} className="p-2 rounded-lg text-red-500 hover:bg-red-50">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {student.sex && (
                  <span className={`px-2 py-0.5 rounded-full font-medium ${student.sex === 'M' ? 'bg-blue-50 text-blue-700' : 'bg-pink-50 text-pink-700'}`}>
                    {student.sex === 'M' ? 'Masculin' : 'Féminin'}
                  </span>
                )}
                {student.birth_date && (
                  <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> {student.birth_date}
                  </span>
                )}
                {student.birth_place && (
                  <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {student.birth_place}
                  </span>
                )}
              </div>
              {student.observation && (
                <p className="mt-2 text-xs text-gray-500 flex items-center gap-1">
                  <FileText className="w-3 h-3" /> {student.observation}
                </p>
              )}
            </div>
          ))
        )}
      </div>

      {/* Edit modal */}
      {editing && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setEditing(null)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-gray-200 sticky top-0 bg-white rounded-t-2xl">
              <h3 className="font-bold text-gray-800">Modifier l'élève</h3>
              <button onClick={() => setEditing(null)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4">
              <div className="mb-4">
                <label className="block text-xs font-medium text-gray-500 mb-2">Photo de l'élève</label>
                <PhotoPicker
                  photo={editing.photo_url}
                  context="edit"
                  onCrop={() => { if (editing.photo_url) { setCropImage(editing.photo_url); setCropContext('edit'); } }}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField label="Matricule" example="001A">
                  <input type="text" value={editing.matricule} onChange={(e) => setEditing({ ...editing, matricule: e.target.value })} placeholder="001A" className="form-input" />
                </FormField>
                <FormField label="Sexe">
                  <select value={editing.sex} onChange={(e) => setEditing({ ...editing, sex: e.target.value })} className="form-input bg-white">
                    <option value="">--</option>
                    <option value="M">Masculin</option>
                    <option value="F">Féminin</option>
                  </select>
                </FormField>
                <FormField label="Nom" required>
                  <input type="text" value={editing.last_name} onChange={(e) => setEditing({ ...editing, last_name: e.target.value })} className="form-input" />
                </FormField>
                <FormField label="Prénom" required>
                  <input type="text" value={editing.first_name} onChange={(e) => setEditing({ ...editing, first_name: e.target.value })} className="form-input" />
                </FormField>
                <FormField label="Date de naissance" example="20/09/2026">
                  <input type="date" value={editing.birth_date} onChange={(e) => setEditing({ ...editing, birth_date: e.target.value })} className="form-input" />
                </FormField>
                <FormField label="Né à" example="Ouagadougou">
                  <input type="text" value={editing.birth_place} onChange={(e) => setEditing({ ...editing, birth_place: e.target.value })} placeholder="ex: Ouagadougou" className="form-input" />
                </FormField>
                <div className="sm:col-span-2">
                  <FormField label="Observations" example="Bon">
                    <input type="text" value={editing.observation} onChange={(e) => setEditing({ ...editing, observation: e.target.value })} placeholder="ex: Bon" className="form-input" />
                  </FormField>
                </div>
              </div>
            </div>
            <div className="flex gap-3 p-4 border-t border-gray-200 sticky bottom-0 bg-white rounded-b-2xl">
              <button
                onClick={saveEdit}
                disabled={saving || !editing.first_name.trim() || !editing.last_name.trim()}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {saving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /> : <Plus className="w-4 h-4" />}
                Enregistrer
              </button>
              <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-200 font-medium">
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FormField({ label, required, example, children }: { label: string; required?: boolean; example?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
        {example && <span className="text-gray-400 font-normal ml-1">ex: {example}</span>}
      </label>
      {children}
    </div>
  );
}
