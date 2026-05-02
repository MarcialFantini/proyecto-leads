import { X, Plus } from 'lucide-react';
import { Button } from '../../../shared/components/Button';

interface LeadTagsProps {
  tags: string[];
  onAddTag: (tag: string) => void;
  onRemoveTag: (tag: string) => void;
}

const PRESET_TAGS = ['urgente', 'seguimiento', 'competidor', 'prioritario', 'no-contactar'];

export function LeadTags({ tags, onAddTag, onRemoveTag }: LeadTagsProps) {
  const availableTags = PRESET_TAGS.filter((t) => !tags.includes(t));

  return (
    <div className="flex flex-wrap gap-1 items-center">
      {tags.map((tag) => (
        <span
          key={tag}
          className="flex items-center gap-0.5 px-2 py-0.5 bg-slate-100 text-slate-700 rounded-full text-xs font-medium"
        >
          {tag}
          <button
            onClick={() => onRemoveTag(tag)}
            className="hover:text-red-500"
          >
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}

      {availableTags.length > 0 && (
        <div className="relative group">
          <button className="flex items-center gap-0.5 px-2 py-0.5 text-xs text-blue-600 hover:text-blue-800">
            <Plus className="w-3 h-3" /> Tag
          </button>

          <div className="absolute left-0 top-full mt-1 hidden group-hover:block z-10">
            <div className="flex flex-wrap gap-1 p-2 bg-white rounded-md shadow-lg border border-slate-200 w-48">
              {availableTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => onAddTag(tag)}
                  className="px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-100 rounded"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {availableTags.length === 0 && tags.length < 5 && (
        <input
          type="text"
          placeholder="nuevo tag..."
          className="px-2 py-0.5 text-xs border border-slate-300 rounded-full w-24"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              const value = (e.target as HTMLInputElement).value.trim().toLowerCase();
              if (value && !tags.includes(value)) {
                onAddTag(value);
                (e.target as HTMLInputElement).value = '';
              }
            }
          }}
        />
      )}
    </div>
  );
}