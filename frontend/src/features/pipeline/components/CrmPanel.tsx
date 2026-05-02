import { useState, useEffect } from 'react';
import { Lead, ContactLogDTO, AnalysisDTO } from '../../../domain/entities/Lead';
import { usePipeline } from '../hooks/usePipeline';
import { X, Phone, Mail, MessageCircle, MapPin, Globe, Plus, Loader2 } from 'lucide-react';

interface CrmPanelProps {
  lead: Lead;
  onClose: () => void;
}

export function CrmPanel({ lead, onClose }: CrmPanelProps) {
  const { logContact, fetchLogs, analyze, loading } = usePipeline();
  const [logs, setLogs] = useState<ContactLogDTO[]>([]);
  const [analysis, setAnalysis] = useState<AnalysisDTO | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [noteType, setNoteType] = useState<'call' | 'email' | 'whatsapp' | 'visit' | 'note'>('note');
  const [noteText, setNoteText] = useState('');

  useEffect(() => {
    fetchLogs(lead.id).then(setLogs);
  }, [lead.id, fetchLogs]);

  const handleAddLog = async () => {
    if (!noteText.trim()) return;
    const result = await logContact(lead.id, { type: noteType, notes: noteText });
    if (result) {
      setLogs((prev) => [result, ...prev]);
      setNoteText('');
      setShowForm(false);
    }
  };

  const handleAnalyze = async () => {
    const result = await analyze(lead.id);
    if (result) setAnalysis(result);
  };

  const typeIcons: Record<string, React.ReactNode> = {
    call: <Phone className="w-3.5 h-3.5" />,
    email: <Mail className="w-3.5 h-3.5" />,
    whatsapp: <MessageCircle className="w-3.5 h-3.5" />,
    visit: <MapPin className="w-3.5 h-3.5" />,
    note: <Plus className="w-3.5 h-3.5" />,
  };

  return (
    <div className="fixed inset-y-0 right-0 w-[400px] bg-white shadow-2xl border-l border-slate-200 z-50 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-800">{lead.name}</h3>
          <p className="text-xs text-slate-500">{lead.type} · {lead.region}</p>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Info */}
      <div className="p-4 border-b border-slate-100 space-y-2">
        {lead.phone && (
          <p className="text-sm text-slate-600 flex items-center gap-2">
            <Phone className="w-3.5 h-3.5" /> {lead.phone}
          </p>
        )}
        {lead.websiteUrl && (
          <a href={lead.websiteUrl} target="_blank" rel="noopener noreferrer"
             className="text-sm text-blue-600 flex items-center gap-2 hover:underline">
            <Globe className="w-3.5 h-3.5" /> {lead.websiteUrl}
          </a>
        )}
        <p className="text-xs text-slate-500">{lead.address}</p>
        {lead.rating && (
          <p className="text-xs text-amber-600">★ {lead.rating} ({lead.reviewCount} reseñas)</p>
        )}
      </div>

      {/* Analysis */}
      <div className="p-4 border-b border-slate-100">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-sm font-semibold text-slate-700">Análisis</h4>
          {!analysis && (
            <button
              onClick={handleAnalyze}
              disabled={loading}
              className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-3 h-3 animate-spin inline" /> : 'Analizar'}
            </button>
          )}
        </div>
        {analysis ? (
          <div className="space-y-2 text-xs">
            <p className="text-slate-600">{analysis.summary}</p>
            {analysis.strengths.length > 0 && (
              <div>
                <span className="font-medium text-emerald-700">Fortalezas:</span>
                <ul className="list-disc list-inside text-slate-600 mt-0.5">
                  {analysis.strengths.map((s: string, i: number) => <li key={i}>{s}</li>)}
                </ul>
              </div>
            )}
            {analysis.weaknesses.length > 0 && (
              <div>
                <span className="font-medium text-red-700">Debilidades:</span>
                <ul className="list-disc list-inside text-slate-600 mt-0.5">
                  {analysis.weaknesses.map((w: string, i: number) => <li key={i}>{w}</li>)}
                </ul>
              </div>
            )}
            <p className="text-slate-600 italic">{analysis.recommendation}</p>
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">Sin análisis generado</p>
        )}
      </div>

      {/* Contact Logs */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-semibold text-slate-700">Historial</h4>
          <button
            onClick={() => setShowForm(!showForm)}
            className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded hover:bg-slate-200"
          >
            + Agregar
          </button>
        </div>

        {showForm && (
          <div className="mb-3 space-y-2 bg-slate-50 p-3 rounded-lg">
            <div className="flex gap-1">
              {(['note', 'call', 'email', 'whatsapp', 'visit'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setNoteType(t)}
                  className={`p-1.5 rounded ${
                    noteType === t ? 'bg-blue-100 text-blue-700' : 'text-slate-400 hover:text-slate-600'
                  }`}
                  title={t}
                >
                  {typeIcons[t]}
                </button>
              ))}
            </div>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Escribí una nota..."
              className="w-full text-sm border border-slate-200 rounded-lg p-2 resize-none"
              rows={3}
            />
            <div className="flex gap-2">
              <button
                onClick={handleAddLog}
                disabled={!noteText.trim() || loading}
                className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700 disabled:opacity-50"
              >
                Guardar
              </button>
              <button
                onClick={() => setShowForm(false)}
                className="text-xs text-slate-500 hover:text-slate-700"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {logs.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">Sin interacciones registradas</p>
        ) : (
          <div className="space-y-2">
            {logs.map((log) => (
              <div key={log.id} className="bg-slate-50 rounded-lg p-2.5">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-slate-500">{typeIcons[log.type]}</span>
                  <span className="text-xs font-medium text-slate-600 capitalize">{log.type}</span>
                  <span className="text-xs text-slate-400 ml-auto">
                    {new Date(log.contactedAt).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })}
                  </span>
                </div>
                <p className="text-xs text-slate-700">{log.notes}</p>
                {log.outcome && (
                  <p className="text-xs text-slate-500 mt-1">Resultado: {log.outcome}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
