import { useState } from 'react';
import { Note } from '../../../domain/entities/Lead';
import { Button } from '../../../shared/components/Button';
import { Plus, X, Clock } from 'lucide-react';

interface LeadNotesProps {
  notes: Note[];
  onAddNote: (content: string) => void;
  reminderAt?: string;
  onSetReminder: (date: string) => void;
}

export function LeadNotes({ notes, onAddNote, reminderAt, onSetReminder }: LeadNotesProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [showReminder, setShowReminder] = useState(false);
  const [reminderDate, setReminderDate] = useState('');

  const handleAddNote = () => {
    if (newNote.trim()) {
      onAddNote(newNote.trim());
      setNewNote('');
      setIsAdding(false);
    }
  };

  const handleSetReminder = () => {
    if (reminderDate) {
      onSetReminder(reminderDate);
      setShowReminder(false);
      setReminderDate('');
    }
  };

  const formatReminder = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-AR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="flex flex-col gap-2">
      {/* Notes */}
      {notes.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {notes.map((note, i) => (
            <div
              key={i}
              className="flex items-start gap-1 px-2 py-1 bg-amber-50 text-amber-800 rounded text-xs"
            >
              <span className="max-w-[200px] truncate">{note.content}</span>
            </div>
          ))}
        </div>
      )}

      {/* Add note button */}
      {isAdding ? (
        <div className="flex gap-1">
          <input
            type="text"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Nueva nota..."
            className="flex-1 px-2 py-1 text-xs border border-slate-300 rounded"
            onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
            autoFocus
          />
          <Button variant="primary" onClick={handleAddNote} className="px-2 py-1">
            <Plus className="w-3 h-3" />
          </Button>
          <Button variant="secondary" onClick={() => setIsAdding(false)} className="px-2 py-1">
            <X className="w-3 h-3" />
          </Button>
        </div>
      ) : (
        <button
          onClick={() => setIsAdding(true)}
          className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1"
        >
          <Plus className="w-3 h-3" /> Agregar nota
        </button>
      )}

      {/* Reminder */}
      {reminderAt && (
        <div className="flex items-center gap-1 text-xs text-amber-600">
          <Clock className="w-3 h-3" />
          Recordatorio: {formatReminder(reminderAt)}
        </div>
      )}

      {showReminder ? (
        <div className="flex gap-1 items-center">
          <input
            type="datetime-local"
            value={reminderDate}
            onChange={(e) => setReminderDate(e.target.value)}
            className="px-2 py-1 text-xs border border-slate-300 rounded"
          />
          <Button variant="primary" onClick={handleSetReminder} className="px-2 py-1">
            <Plus className="w-3 h-3" />
          </Button>
          <Button variant="secondary" onClick={() => setShowReminder(false)} className="px-2 py-1">
            <X className="w-3 h-3" />
          </Button>
        </div>
      ) : !reminderAt && (
        <button
          onClick={() => setShowReminder(true)}
          className="text-xs text-amber-600 hover:text-amber-800 flex items-center gap-1"
        >
          <Clock className="w-3 h-3" /> Agregar recordatorio
        </button>
      )}
    </div>
  );
}