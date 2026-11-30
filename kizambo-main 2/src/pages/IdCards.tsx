import { useState, useRef } from 'react';
import jsPDF from 'jspdf';
import { useData } from '@/context/DataContext';
import { IdCard, Printer, FileDown, Search, User, Check, X } from 'lucide-react';
import type { Establishment, Student } from '@/lib/db';
import { saveFile } from '@/lib/download';

export default function IdCards() {
  const { establishment, students } = useData();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [selectAll, setSelectAll] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [side, setSide] = useState<'recto' | 'verso'>('recto');
  const printRef = useRef<HTMLDivElement>(null);

  const est = establishment as Establishment | null;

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

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selectAll) {
      setSelected(new Set());
      setSelectAll(false);
    } else {
      setSelected(new Set(sorted.map((s) => s.id)));
      setSelectAll(true);
    }
  }

  const selectedStudents = sorted.filter((s) => selected.has(s.id));

  function buildPrintHTML(studentsToPrint: Student[], estData: Establishment | null, sideToPrint: 'recto' | 'verso'): string {
    const cards = studentsToPrint.map((s) => buildCardHTML(s, estData, sideToPrint)).join('\n');
    return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
    <title>Cartes d'identité scolaire - ${sideToPrint}</title>
    <style>
      @page { size: A4; margin: 10mm; }
      * { margin: 0; padding: 0; box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      body { font-family: 'Segoe UI', Arial, sans-serif; background: #fff; }
      .sheet { display: grid; grid-template-columns: 85.6mm 85.6mm; gap: 8mm 8mm; justify-content: center; padding: 0; }
      .card-slot { position: relative; }
      .cut-line { position: absolute; top: -1mm; left: -1mm; right: -1mm; bottom: -1mm; border: 0.3mm dashed #bbb; border-radius: 3mm; pointer-events: none; }
    </style></head><body>
    <div class="sheet">
      ${cards}
    </div>
    <script>window.onload=function(){window.print()}</script>
    </body></html>`;
  }

  function buildCardHTML(s: Student, estData: Establishment | null, sideToPrint: 'recto' | 'verso'): string {
    if (sideToPrint === 'recto') {
      const photo = s.photo_url
        ? `<img src="${s.photo_url}" style="width:100%;height:100%;object-fit:cover;border-radius:2mm" />`
        : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#f3f4f6;border-radius:2mm"><span style="font-size:10px;color:#9ca3af">Photo</span></div>`;
      const logo = estData?.logo_url
        ? `<img src="${estData.logo_url}" style="max-width:16px;max-height:16px;object-fit:contain" />`
        : '';
      return `<div class="card-slot"><div class="cut-line"></div>
      <div style="width:85.6mm;height:54mm;border:0.5mm solid #c4c4c4;border-radius:3mm;overflow:hidden;display:flex;flex-direction:column;background:#fff;line-height:1.25">
        <div style="display:flex;align-items:center;gap:1.2mm;background:linear-gradient(135deg,#b91c1c,#dc2626);padding:1.2mm 2mm;color:#fff">
          ${logo ? `<div style="width:5mm;height:5mm;flex-shrink:0;display:flex;align-items:center;justify-content:center">${logo}</div>` : ''}
          <div style="flex:1;min-width:0">
            <div style="font-weight:800;font-size:9.5px;line-height:1.1;letter-spacing:0.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${estData?.name || 'Établissement'}</div>
            <div style="font-size:7px;opacity:0.85;font-weight:500">${estData?.school_year || ''}</div>
          </div>
        </div>
        <div style="text-align:center;padding:0.6mm 0;background:linear-gradient(to right,#fef3c7,#fde68a,#fef3c7);border-bottom:0.3mm solid #e5e7eb">
          <div style="font-weight:800;font-size:8px;color:#1f2937;letter-spacing:0.8px;line-height:1.1">BURKINA FASO</div>
          <div style="font-size:5.5px;color:#6b7280;font-style:italic;line-height:1.1;margin-top:0.2mm">La patrie ou la mort, nous vaincrons !</div>
        </div>
        <div style="text-align:center;font-weight:800;font-size:8px;color:#dc2626;padding:0.6mm 0;letter-spacing:0.3px;border-bottom:0.3mm solid #fca5a5;background:#fef2f2">CARTE D'IDENTITÉ SCOLAIRE</div>
        <div style="display:flex;gap:2mm;padding:1.8mm 2mm;flex:1;align-items:flex-start">
          <div style="width:18mm;height:22mm;flex-shrink:0;border:0.3mm solid #d1d5db;border-radius:1.5mm;overflow:hidden;box-shadow:0 0.3mm 0.6mm rgba(0,0,0,0.08)">${photo}</div>
          <div style="flex:1;font-size:7.5px;line-height:1.6;color:#1f2937">
            <div style="margin-bottom:0.3mm"><span style="font-weight:700;color:#6b7280;font-size:6.5px">Nom:</span> <span style="font-weight:700">${s.last_name}</span></div>
            <div style="margin-bottom:0.3mm"><span style="font-weight:700;color:#6b7280;font-size:6.5px">Prénom(s):</span> <span style="font-weight:600">${s.first_name}</span></div>
            <div style="margin-bottom:0.3mm"><span style="font-weight:700;color:#6b7280;font-size:6.5px">Né(e) le:</span> ${s.birth_date || '...'}</div>
            <div style="margin-bottom:0.3mm"><span style="font-weight:700;color:#6b7280;font-size:6.5px">À:</span> ${s.birth_place || '...'}</div>
            <div style="margin-bottom:0.3mm"><span style="font-weight:700;color:#6b7280;font-size:6.5px">Sexe:</span> ${s.sex === 'M' ? 'Masculin' : s.sex === 'F' ? 'Féminin' : '...'}</div>
            <div style="margin-top:0.8mm"><span style="font-weight:700;color:#6b7280;font-size:6.5px">N° PV:</span> <span style="border-bottom:0.3mm solid #9ca3af;display:inline-block;width:24mm">&nbsp;</span></div>
          </div>
        </div>
        <div style="display:flex;height:2mm">
          <div style="flex:1;background:#dc2626"></div>
          <div style="flex:1;background:#f59e0b"></div>
          <div style="flex:1;background:#16a34a"></div>
        </div>
      </div></div>`;
    } else {
      return `<div class="card-slot"><div class="cut-line"></div>
      <div style="width:85.6mm;height:54mm;border:0.5mm solid #c4c4c4;border-radius:3mm;overflow:hidden;display:flex;flex-direction:column;background:#fff;line-height:1.3">
        <div style="background:linear-gradient(135deg,#15803d,#16a34a);padding:1.5mm 2mm;color:#fff;font-weight:800;font-size:9px;letter-spacing:0.5px">INFORMATIONS</div>
        <div style="padding:2.5mm 2mm;flex:1;display:flex;flex-direction:column;justify-content:space-between">
          <div style="font-size:7.5px;line-height:1.5">
            <div style="font-weight:700;margin-bottom:1mm;color:#374151;font-size:7px">Personne à prévenir en cas de besoin:</div>
            <div style="margin-bottom:0.3mm"><span style="font-weight:700;color:#6b7280;font-size:6.5px">Nom:</span> <span style="font-weight:600">${estData?.director_name || '...'}</span></div>
            <div><span style="font-weight:700;color:#6b7280;font-size:6.5px">Téléphone:</span> ${estData?.phone || '...'}</div>
          </div>
          <div style="display:flex;justify-content:space-between;gap:3mm;margin-top:1mm">
            <div style="flex:1">
              <div style="font-size:6px;color:#6b7280;margin-bottom:7mm;text-align:center;font-weight:600">Signature de l'élève</div>
              <div style="border-top:0.3mm solid #9ca3af;height:8mm"></div>
            </div>
            <div style="flex:1">
              <div style="font-size:6px;color:#6b7280;margin-bottom:7mm;text-align:center;font-weight:600">Signature du Directeur</div>
              <div style="border-top:0.3mm solid #9ca3af;height:8mm"></div>
            </div>
          </div>
        </div>
        <div style="display:flex;height:2mm">
          <div style="flex:1;background:#dc2626"></div>
          <div style="flex:1;background:#f59e0b"></div>
          <div style="flex:1;background:#16a34a"></div>
        </div>
      </div></div>`;
    }
  }

  function handlePrint() {
    if (selectedStudents.length === 0) return;
    const html = buildPrintHTML(selectedStudents, est, side);
    const printWin = window.open('', '_blank', 'width=900,height=700');
    if (!printWin) return;
    printWin.document.write(html);
    printWin.document.close();
  }

  async function handleDownloadPDF() {
    if (selectedStudents.length === 0 || !est) return;
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageW = 210;
    const pageH = 297;
    const cardW = 85.6;
    const cardH = 54;
    const gapX = 8;
    const gapY = 8;
    const startX = (pageW - 2 * cardW - gapX) / 2;
    const startY = 12;

    for (let i = 0; i < selectedStudents.length; i++) {
      const pageIndex = Math.floor(i / 10);
      const slotIndex = i % 10;
      if (slotIndex === 0 && pageIndex > 0) doc.addPage();

      const col = slotIndex % 2;
      const row = Math.floor(slotIndex / 2);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);

      drawCardPDF(doc, selectedStudents[i], est, x, y, cardW, cardH, side);
    }

    const blob = doc.output('blob');
    await saveFile({ blob, fileName: `Cartes_Identite_${side}.pdf` });
  }

  function drawCardPDF(doc: any, s: Student, estData: Establishment, x: number, y: number, w: number, h: number, sideToDraw: 'recto' | 'verso') {
    // Border
    doc.setDrawColor(209, 213, 219);
    doc.setLineWidth(0.5);
    doc.roundedRect(x, y, w, h, 3, 3, 'S');

    if (sideToDraw === 'recto') {
      // Header bar
      doc.setFillColor(185, 28, 28);
      doc.roundedRect(x, y, w, 9, 3, 3, 'F');
      doc.rect(x, y + 6, w, 3, 'F');

      // Logo
      if (estData.logo_url) {
        try { doc.addImage(estData.logo_url, 'JPEG', x + 2, y + 1.5, 5.5, 5.5); } catch {}
      }
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255, 255, 255);
      doc.text(estData.name || 'Établissement', x + 9, y + 4.5);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(255, 220, 220);
      doc.text(estData.school_year || '', x + 9, y + 7.5);

      // BURKINA FASO + Devise
      doc.setFillColor(254, 243, 199);
      doc.rect(x, y + 9, w, 4.5, 'F');
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(31, 41, 55);
      doc.text('BURKINA FASO', x + w / 2, y + 11.5, { align: 'center' });
      doc.setFontSize(5.5);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(107, 114, 128);
      doc.text('La patrie ou la mort, nous vaincrons !', x + w / 2, y + 13.5, { align: 'center' });

      // Title
      doc.setFillColor(254, 242, 242);
      doc.rect(x, y + 13.5, w, 3.5, 'F');
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(220, 38, 38);
      doc.text("CARTE D'IDENTITE SCOLAIRE", x + w / 2, y + 16, { align: 'center' });
      doc.setDrawColor(252, 165, 165);
      doc.setLineWidth(0.3);
      doc.line(x + 2, y + 17, x + w - 2, y + 17);

      // Photo
      const photoX = x + 2.5;
      const photoY = y + 18.5;
      const photoW = 18;
      const photoH = 22;
      if (s.photo_url) {
        try { doc.addImage(s.photo_url, 'JPEG', photoX, photoY, photoW, photoH); } catch {}
      } else {
        doc.setFillColor(243, 244, 246);
        doc.rect(photoX, photoY, photoW, photoH, 'F');
        doc.setFontSize(7);
        doc.setTextColor(156, 163, 175);
        doc.text('Photo', photoX + photoW / 2, photoY + photoH / 2, { align: 'center' });
      }
      doc.setDrawColor(209, 213, 219);
      doc.setLineWidth(0.3);
      doc.rect(photoX, photoY, photoW, photoH, 'S');

      // Info
      const infoX = photoX + photoW + 2.5;
      doc.setTextColor(31, 41, 55);
      let iy = photoY + 3.5;
      doc.setFontSize(6.5); doc.setFont('helvetica', 'bold'); doc.setTextColor(107, 114, 128); doc.text('Nom:', infoX, iy);
      doc.setFontSize(8); doc.setFont('helvetica', 'bold'); doc.setTextColor(31, 41, 55); doc.text(s.last_name, infoX + 9, iy); iy += 5;
      doc.setFontSize(6.5); doc.setFont('helvetica', 'bold'); doc.setTextColor(107, 114, 128); doc.text('Prénom(s):', infoX, iy);
      doc.setFontSize(7.5); doc.setFont('helvetica', 'normal'); doc.setTextColor(31, 41, 55); doc.text(s.first_name, infoX + 14, iy); iy += 5;
      doc.setFontSize(6.5); doc.setFont('helvetica', 'bold'); doc.setTextColor(107, 114, 128); doc.text('Né(e) le:', infoX, iy);
      doc.setFontSize(7.5); doc.setFont('helvetica', 'normal'); doc.setTextColor(31, 41, 55); doc.text(s.birth_date || '...', infoX + 11, iy); iy += 5;
      doc.setFontSize(6.5); doc.setFont('helvetica', 'bold'); doc.setTextColor(107, 114, 128); doc.text('A:', infoX, iy);
      doc.setFontSize(7.5); doc.setFont('helvetica', 'normal'); doc.setTextColor(31, 41, 55); doc.text(s.birth_place || '...', infoX + 4, iy); iy += 5;
      doc.setFontSize(6.5); doc.setFont('helvetica', 'bold'); doc.setTextColor(107, 114, 128); doc.text('Sexe:', infoX, iy);
      doc.setFontSize(7.5); doc.setFont('helvetica', 'normal'); doc.setTextColor(31, 41, 55); doc.text(s.sex === 'M' ? 'Masculin' : s.sex === 'F' ? 'Féminin' : '...', infoX + 8, iy); iy += 6;
      doc.setFontSize(6.5); doc.setFont('helvetica', 'bold'); doc.setTextColor(107, 114, 128); doc.text('N° PV:', infoX, iy);
      doc.setDrawColor(156, 163, 175); doc.setLineWidth(0.3); doc.line(infoX + 9, iy, infoX + 30, iy);

      // Bottom stripes
      doc.setFillColor(220, 38, 38); doc.rect(x, y + h - 2, w / 3, 2, 'F');
      doc.setFillColor(245, 158, 11); doc.rect(x + w / 3, y + h - 2, w / 3, 2, 'F');
      doc.setFillColor(22, 163, 74); doc.rect(x + 2 * w / 3, y + h - 2, w / 3, 2, 'F');
    } else {
      // Verso
      doc.setFillColor(21, 128, 61);
      doc.roundedRect(x, y, w, 8, 3, 3, 'F');
      doc.rect(x, y + 5, w, 3, 'F');
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255, 255, 255);
      doc.text('INFORMATIONS', x + 3, y + 5.5);

      // Contact
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(55, 65, 81);
      doc.text('Personne à prévenir en cas de besoin:', x + 3, y + 13.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(31, 41, 55);
      doc.setFontSize(7.5);
      doc.text(`Nom: ${estData.director_name || '...'}`, x + 3, y + 19);
      doc.text(`Téléphone: ${estData.phone || '...'}`, x + 3, y + 24);

      // Signatures
      doc.setFontSize(6);
      doc.setTextColor(107, 114, 128);
      doc.text("Signature de l'élève", x + w / 4, y + 37, { align: 'center' });
      doc.text('Signature du Directeur', x + (3 * w) / 4, y + 37, { align: 'center' });
      doc.setDrawColor(156, 163, 175);
      doc.setLineWidth(0.3);
      doc.line(x + 4, y + 44, x + w / 2 - 3, y + 44);
      doc.line(x + w / 2 + 3, y + 44, x + w - 4, y + 44);

      // Bottom stripes
      doc.setFillColor(220, 38, 38); doc.rect(x, y + h - 2, w / 3, 2, 'F');
      doc.setFillColor(245, 158, 11); doc.rect(x + w / 3, y + h - 2, w / 3, 2, 'F');
      doc.setFillColor(22, 163, 74); doc.rect(x + 2 * w / 3, y + h - 2, w / 3, 2, 'F');
    }

    // Cut guide
    doc.setDrawColor(187, 187, 187);
    doc.setLineWidth(0.2);
    doc.setLineDashPattern([0.5, 0.5], 0);
    doc.roundedRect(x - 1, y - 1, w + 2, h + 2, 3, 3, 'S');
    doc.setLineDashPattern([], 0);
  }

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      {!est && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-yellow-50 text-yellow-700 text-sm border border-yellow-200">
          <IdCard className="w-4 h-4 flex-shrink-0" />
          <span>Configurez d'abord votre établissement pour générer les cartes.</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-red-500 to-red-700 text-white shadow-md">
            <IdCard className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-800">Cartes d'identité scolaire</h3>
            <p className="text-sm text-gray-500">{selected.size} élève(s) sélectionné(s) sur {students.length}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-gray-300 overflow-hidden">
            <button
              onClick={() => setSide('recto')}
              className={`px-4 py-2 text-sm font-medium transition-colors ${side === 'recto' ? 'bg-red-700 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
            >
              Recto
            </button>
            <button
              onClick={() => setSide('verso')}
              className={`px-4 py-2 text-sm font-medium transition-colors ${side === 'verso' ? 'bg-red-700 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
            >
              Verso
            </button>
          </div>
          <button
            onClick={() => setShowPreview(!showPreview)}
            disabled={selectedStudents.length === 0}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-700 text-white font-semibold hover:bg-gray-800 disabled:opacity-50 transition-colors text-sm"
          >
            {showPreview ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
            {showPreview ? 'Masquer aperçu' : 'Aperçu'}
          </button>
          <button
            onClick={handlePrint}
            disabled={selectedStudents.length === 0 || !est}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors text-sm"
          >
            <Printer className="w-4 h-4" />
            Imprimer
          </button>
          <button
            onClick={handleDownloadPDF}
            disabled={selectedStudents.length === 0 || !est}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-700 text-white font-semibold hover:bg-red-800 disabled:opacity-50 transition-colors text-sm"
          >
            <FileDown className="w-4 h-4" />
            PDF
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative flex-1 max-w-sm w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un élève..."
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-300 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none text-sm"
          />
        </div>
        <button
          onClick={toggleSelectAll}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-100 text-gray-700 font-medium hover:bg-gray-200 transition-colors text-sm whitespace-nowrap"
        >
          {selectAll ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
          {selectAll ? 'Tout désélectionner' : 'Tout sélectionner'}
        </button>
      </div>

      {/* Student selection grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((student) => (
          <label
            key={student.id}
            className={`bg-white rounded-xl border-2 p-3 flex items-center gap-3 cursor-pointer transition-all ${selected.has(student.id) ? 'border-red-500 bg-red-50' : 'border-gray-200 hover:border-gray-300'}`}
          >
            <input
              type="checkbox"
              checked={selected.has(student.id)}
              onChange={() => toggleSelect(student.id)}
              className="w-4 h-4 accent-red-600 flex-shrink-0"
            />
            {student.photo_url ? (
              <img src={student.photo_url} alt="" className="w-10 h-12 rounded object-cover flex-shrink-0" />
            ) : (
              <div className="w-10 h-12 rounded bg-gray-100 flex items-center justify-center flex-shrink-0">
                <User className="w-5 h-5 text-gray-300" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="font-medium text-sm text-gray-800 truncate">{student.last_name} {student.first_name}</p>
              <p className="text-xs text-gray-400">{student.matricule || 'Pas de matricule'}</p>
            </div>
          </label>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-gray-400">
          <IdCard className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>{students.length === 0 ? 'Aucun élève inscrit.' : 'Aucun résultat.'}</p>
        </div>
      )}

      {/* Preview */}
      {showPreview && selectedStudents.length > 0 && (
        <div ref={printRef} className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
          <h3 className="font-bold text-gray-800 mb-4">Aperçu - {side === 'recto' ? 'Recto' : 'Verso'} ({selectedStudents.length} cartes)</h3>
          <div
            className="grid gap-4"
            style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}
            dangerouslySetInnerHTML={{
              __html: selectedStudents.map((s) => buildCardHTML(s, est, side)).join(''),
            }}
          />
          <p className="text-xs text-gray-400 mt-4 text-center">
            Format: CR80 (85,6 x 54 mm) - 10 cartes par feuille A4 (2 colonnes x 5 lignes) - Traits de coupe inclus
          </p>
        </div>
      )}
    </div>
  );
}
