import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { EQUIPMENT_OPTIONS, MUSCLE_GROUPS } from '../lib/exerciseCatalog';
import {
  FIELD_LIMITS,
  type CustomExerciseDoc,
  type ExerciseCatalogItem,
} from '../types';

interface ExerciseLibraryViewProps {
  catalog: ExerciseCatalogItem[];
  customExercises: CustomExerciseDoc[];
  catalogSource: 'remote' | 'cache' | 'fallback';
  loading: boolean;
  onCreateCustom: (data: {
    name: string;
    primaryMuscle: string;
    equipment: string;
    category: string;
    instructions: string;
  }) => Promise<ExerciseCatalogItem>;
  onUpdateCustom: (
    id: string,
    data: {
      name: string;
      primaryMuscle: string;
      equipment: string;
      category: string;
      instructions: string;
    }
  ) => Promise<void>;
  onDeleteCustom: (id: string) => Promise<void>;
}

const MUSCLE_CHOICES = MUSCLE_GROUPS.filter((m) => m !== 'All');
const EQUIPMENT_CHOICES = EQUIPMENT_OPTIONS.filter((e) => e !== 'All');

export const ExerciseLibraryView: React.FC<ExerciseLibraryViewProps> = ({
  catalog,
  customExercises,
  catalogSource,
  loading,
  onCreateCustom,
  onUpdateCustom,
  onDeleteCustom,
}) => {
  const [scope, setScope] = useState<'all' | 'custom'>('all');
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState('All');
  const [equipment, setEquipment] = useState('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(50);

  // Modal state for creating / editing custom exercises
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CustomExerciseDoc | null>(null);
  const [formName, setFormName] = useState('');
  const [formMuscle, setFormMuscle] = useState('Chest');
  const [formEquipment, setFormEquipment] = useState('Dumbbell');
  const [formCategory, setFormCategory] = useState('Strength');
  const [formInstructions, setFormInstructions] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((item) => {
      if (scope === 'custom' && !item.isCustom) return false;
      if (muscle !== 'All' && item.primaryMuscle !== muscle) return false;
      if (equipment !== 'All' && item.equipment !== equipment) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.primaryMuscle.toLowerCase().includes(q) ||
        item.equipment.toLowerCase().includes(q)
      );
    });
  }, [catalog, scope, query, muscle, equipment]);

  const openCreateModal = () => {
    setEditing(null);
    setFormName('');
    setFormMuscle('Chest');
    setFormEquipment('Dumbbell');
    setFormCategory('Strength');
    setFormInstructions('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (doc: CustomExerciseDoc) => {
    setEditing(doc);
    setFormName(doc.name);
    setFormMuscle(doc.primaryMuscle);
    setFormEquipment(doc.equipment);
    setFormCategory(doc.category);
    setFormInstructions(doc.instructions);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = formName.trim();
    if (!trimmed) {
      setFormError('Exercise name is required.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        name: trimmed.slice(0, FIELD_LIMITS.exerciseNameMax),
        primaryMuscle: formMuscle,
        equipment: formEquipment,
        category: formCategory,
        instructions: formInstructions
          .trim()
          .slice(0, FIELD_LIMITS.instructionsMax),
      };
      if (editing) {
        await onUpdateCustom(editing.id, payload);
      } else {
        await onCreateCustom(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to save exercise.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight leading-none text-[#F4F5F7]">
            Library
          </h1>
          <p className="text-sm text-[#939AA8] mt-1.5 font-mono-num">
            {loading
              ? 'Loading exercises...'
              : `${catalog.length} exercises · ${customExercises.length} custom${
                  catalogSource === 'fallback' ? ' · offline starter set' : ''
                }`}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#C8F135] text-[#0A0B0D] text-sm font-semibold hover:bg-[#D4F755] transition whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Custom exercise
        </button>
      </div>

      {/* Controls */}
      <div className="rounded-2xl bg-[#131519] border border-white/8 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0A0B0D] border border-white/8 shrink-0">
            <button
              type="button"
              onClick={() => {
                setScope('all');
                setVisibleCount(50);
              }}
              className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                scope === 'all'
                  ? 'bg-[#C8F135] text-[#0A0B0D]'
                  : 'text-[#939AA8] hover:text-[#F4F5F7]'
              }`}
            >
              All ({catalog.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setScope('custom');
                setVisibleCount(50);
              }}
              className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                scope === 'custom'
                  ? 'bg-[#C8F135] text-[#0A0B0D]'
                  : 'text-[#939AA8] hover:text-[#F4F5F7]'
              }`}
            >
              Custom ({customExercises.length})
            </button>
          </div>

          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#939AA8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(50);
              }}
              placeholder="Search exercises by name, muscle, or equipment..."
              className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#0A0B0D] border border-white/10 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8F135]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5">
          <select
            aria-label="Filter by muscle"
            value={muscle}
            onChange={(e) => {
              setMuscle(e.target.value);
              setVisibleCount(50);
            }}
            className="min-h-[42px] px-3 rounded-xl bg-[#0A0B0D] border border-white/10 text-xs font-medium text-[#F4F5F7] focus:outline-none focus:border-[#C8F135]"
          >
            {MUSCLE_GROUPS.map((m) => (
              <option key={m} value={m}>
                {m === 'All' ? 'All muscles' : m}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by equipment"
            value={equipment}
            onChange={(e) => {
              setEquipment(e.target.value);
              setVisibleCount(50);
            }}
            className="min-h-[42px] px-3 rounded-xl bg-[#0A0B0D] border border-white/10 text-xs font-medium text-[#F4F5F7] focus:outline-none focus:border-[#C8F135]"
          >
            {EQUIPMENT_OPTIONS.map((eq) => (
              <option key={eq} value={eq}>
                {eq === 'All' ? 'All equipment' : eq}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-16 rounded-2xl bg-[#131519] border border-white/6 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#131519] border border-white/8 p-10 text-center space-y-3">
          <p className="text-sm text-[#939AA8]">
            {scope === 'custom' && customExercises.length === 0
              ? "You haven't added any custom exercises yet."
              : 'No exercises match your current filters.'}
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#C8F135] text-[#0A0B0D] text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create custom exercise
          </button>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#131519] border border-white/8 divide-y divide-white/6 overflow-hidden">
          {filtered.slice(0, visibleCount).map((item) => {
            const isExpanded = expandedId === item.id;
            const customDoc = item.isCustom
              ? customExercises.find((c) => c.id === item.id)
              : undefined;
            return (
              <div key={item.id} className="px-4 sm:px-5 py-3.5">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <h3 className="text-sm sm:text-base font-semibold text-[#F4F5F7] truncate">
                      {item.name}
                    </h3>
                    <p className="text-xs text-[#939AA8] mt-0.5 flex flex-wrap items-center gap-x-2">
                      <span>{item.primaryMuscle}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.equipment}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.category}</span>
                      {item.isCustom && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#C8F135]">Custom</span>
                        </>
                      )}
                    </p>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {customDoc && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(customDoc)}
                          aria-label={`Edit ${item.name}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#939AA8] hover:text-[#F4F5F7] hover:bg-white/6 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteCustom(customDoc.id)}
                          aria-label={`Delete ${item.name}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#939AA8] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : item.id)}
                      aria-label={isExpanded ? 'Hide details' : 'Show details'}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#939AA8] hover:text-[#F4F5F7] hover:bg-white/6 cursor-pointer"
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-white/6 space-y-2">
                    {item.secondaryMuscles.length > 0 && (
                      <p className="text-xs text-[#939AA8]">
                        Secondary: {item.secondaryMuscles.join(', ')}
                      </p>
                    )}
                    {item.instructions.length > 0 ? (
                      <ol className="pl-4 space-y-1.5 text-xs text-[#C8CDD8] list-decimal leading-relaxed">
                        {item.instructions.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    ) : (
                      <p className="text-xs text-[#6B7280]">
                        No instructions recorded for this exercise.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {filtered.length > visibleCount && (
            <div className="p-4">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 50)}
                className="w-full min-h-[44px] rounded-xl border border-white/12 text-xs font-semibold text-[#F4F5F7] hover:bg-white/6 transition-colors cursor-pointer"
              >
                Load more ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Create/Edit Custom Exercise Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm sm:p-4">
          <form
            onSubmit={(e) => void handleSave(e)}
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#131519] border-t sm:border border-white/12 p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-bold text-[#F4F5F7]">
                {editing ? 'Edit custom exercise' : 'New custom exercise'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#939AA8] hover:text-[#F4F5F7] hover:bg-white/6 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#939AA8] mb-1.5">
                Exercise name
              </label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                maxLength={FIELD_LIMITS.exerciseNameMax}
                placeholder="e.g., Landmine Chest Press"
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#0A0B0D] border border-white/12 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8F135]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#939AA8] mb-1.5">
                  Muscle
                </label>
                <select
                  value={formMuscle}
                  onChange={(e) => setFormMuscle(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#0A0B0D] border border-white/12 text-sm text-[#F4F5F7] focus:outline-none focus:border-[#C8F135]"
                >
                  {MUSCLE_CHOICES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#939AA8] mb-1.5">
                  Equipment
                </label>
                <select
                  value={formEquipment}
                  onChange={(e) => setFormEquipment(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#0A0B0D] border border-white/12 text-sm text-[#F4F5F7] focus:outline-none focus:border-[#C8F135]"
                >
                  {EQUIPMENT_CHOICES.map((eq) => (
                    <option key={eq} value={eq}>
                      {eq}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#939AA8] mb-1.5">
                  Category
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#0A0B0D] border border-white/12 text-sm text-[#F4F5F7] focus:outline-none focus:border-[#C8F135]"
                >
                  {[
                    'Strength',
                    'Stretching',
                    'Cardio',
                    'Plyometrics',
                    'Powerlifting',
                  ].map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#939AA8] mb-1.5">
                Form notes (optional)
              </label>
              <textarea
                value={formInstructions}
                onChange={(e) => setFormInstructions(e.target.value)}
                maxLength={FIELD_LIMITS.instructionsMax}
                rows={3}
                placeholder="Grip width, bench angle, tempo cues..."
                className="w-full px-4 py-3 rounded-xl bg-[#0A0B0D] border border-white/12 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8F135] resize-none"
              />
            </div>

            {formError && <p className="text-xs text-rose-400">{formError}</p>}

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[48px] rounded-xl bg-[#C8F135] text-[#0A0B0D] text-sm font-semibold hover:bg-[#D4F755] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Create exercise'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
