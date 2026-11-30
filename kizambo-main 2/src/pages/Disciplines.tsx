import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { db, uid } from '@/lib/db';
import { BookOpen, Plus, Trash2, GripVertical } from 'lucide-react';

export default function Disciplines() {
  const { disciplines, refreshDisciplines } = useData();
  const [newName, setNewName] = useState('');
  const [newCoef, setNewCoef] = useState('1');
  const [adding, setAdding] = useState(false);

  async function addDiscipline() {
    if (!newName.trim()) return;
    setAdding(true);
    const maxOrder = disciplines.length > 0 ? Math.max(...disciplines.map((d) => d.display_order)) : 0;
    await db.disciplines.add({
      id: uid(),
      name: newName.trim(),
      coefficient: parseInt(newCoef) || 1,
      display_order: maxOrder + 1,
    });
    setNewName('');
    setNewCoef('1');
    await refreshDisciplines();
    setAdding(false);
  }

  async function updateCoef(id: string, coef: number) {
    await db.disciplines.update(id, { coefficient: coef });
    await refreshDisciplines();
  }

  async function updateName(id: string, name: string) {
    await db.disciplines.update(id, { name });
    await refreshDisciplines();
  }

  async function deleteDiscipline(id: string) {
    await db.disciplines.delete(id);
    await refreshDisciplines();
  }

  async function moveOrder(id: string, direction: 'up' | 'down') {
    const sorted = [...disciplines].sort((a, b) => a.display_order - b.display_order);
    const idx = sorted.findIndex((d) => d.id === id);
    if (idx < 0) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const a = sorted[idx];
    const b = sorted[swapIdx];
    await db.disciplines.update(a.id, { display_order: b.display_order });
    await db.disciplines.update(b.id, { display_order: a.display_order });
    await refreshDisciplines();
  }

  const sorted = [...disciplines].sort((a, b) => a.display_order - b.display_order);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Add new */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Plus className="w-5 h-5 text-green-600" />
          Ajouter une discipline
        </h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addDiscipline()}
            placeholder="Nom de la discipline (ex: Français)"
            className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none"
          />
          <div className="flex gap-2">
            <input
              type="number"
              value={newCoef}
              onChange={(e) => setNewCoef(e.target.value)}
              min="1"
              max="10"
              className="w-20 px-4 py-2.5 rounded-lg border border-gray-300 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none text-center"
            />
            <button
              onClick={addDiscipline}
              disabled={adding || !newName.trim()}
              className="px-6 py-2.5 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {adding ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /> : <Plus className="w-4 h-4" />}
              Ajouter
            </button>
          </div>
        </div>
      </div>

      {/* List */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-gradient-to-r from-yellow-500 to-yellow-600 px-5 py-3">
          <h3 className="font-bold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Disciplines et coefficients ({sorted.length})
          </h3>
        </div>
        {sorted.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>Aucune discipline. Ajoutez-en une ci-dessus.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {sorted.map((disc, idx) => (
              <div
                key={disc.id}
                className="flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors group"
              >
                <div className="flex flex-col">
                  <button
                    onClick={() => moveOrder(disc.id, 'up')}
                    disabled={idx === 0}
                    className="text-gray-300 hover:text-gray-600 disabled:opacity-20"
                  >
                    <GripVertical className="w-4 h-4 rotate-180" />
                  </button>
                  <button
                    onClick={() => moveOrder(disc.id, 'down')}
                    disabled={idx === sorted.length - 1}
                    className="text-gray-300 hover:text-gray-600 disabled:opacity-20"
                  >
                    <GripVertical className="w-4 h-4" />
                  </button>
                </div>
                <div className="w-8 h-8 rounded-lg bg-red-100 text-red-700 flex items-center justify-center text-sm font-bold">
                  {idx + 1}
                </div>
                <input
                  type="text"
                  value={disc.name}
                  onChange={(e) => updateName(disc.id, e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg border border-transparent hover:border-gray-200 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none font-medium text-gray-800"
                />
                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-500 hidden sm:inline">Coef.</label>
                  <input
                    type="number"
                    value={disc.coefficient}
                    onChange={(e) => updateCoef(disc.id, parseInt(e.target.value) || 1)}
                    min="1"
                    max="10"
                    className="w-16 px-3 py-2 rounded-lg border border-gray-200 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none text-center font-semibold"
                  />
                </div>
                <button
                  onClick={() => deleteDiscipline(disc.id)}
                  className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
