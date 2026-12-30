import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Search, X } from 'lucide-react';
import { EQUIPMENT_OPTIONS, MUSCLE_GROUPS } from '../lib/exerciseCatalog';
import { FIELD_LIMITS, type ExerciseCatalogItem } from '../types';

interface ExercisePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  exercises: ExerciseCatalogItem[];
  catalogSource: 'remote' | 'cache' | 'fallback';
  loading: boolean;
  alreadySelectedIds?: Set<string>;
  onSelect: (exercise: ExerciseCatalogItem) => void;
  onCreateCustom: (data: {
    name: string;
    primaryMuscle: string;
    equipment: string;
    category: string;
    instructions: string;
  }) => Promise<ExerciseCatalogItem>;
}

const MUSCLE_CHOICES = MUSCLE_GROUPS.filter((m) => m !== 'All');
const EQUIPMENT_CHOICES = EQUIPMENT_OPTIONS.filter((e) => e !== 'All');

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  isOpen,
  onClose,
  exercises,
  loading,
  alreadySelectedIds,
  onSelect,
  onCreateCustom,
}) => {
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<string>('All');
  const [equipment, setEquipment] = useState<string>('All');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(40);

  // Custom exercise form state
  const [customName, setCustomName] = useState('');
  const [customMuscle, setCustomMuscle] = useState<string>('Chest');
  const [customEquipment, setCustomEquipment] = useState<string>('Dumbbell');
  const [customCategory, setCustomCategory] = useState<string>('Strength');
  const [customInstructions, setCustomInstructions] = useState('');
  const [customError, setCustomError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((item) => {
      if (muscle !== 'All' && item.primaryMuscle !== muscle) return false;
      if (equipment !== 'All' && item.equipment !== equipment) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.primaryMuscle.toLowerCase().includes(q) ||
        item.equipment.toLowerCase().includes(q)
      );
    });
  }, [exercises, query, muscle, equipment]);

  if (!isOpen) return null;

  const handleCreateCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) {
      setCustomError('Enter an exercise name.');
      return;
    }
    setCustomError(null);
    setCreating(true);
    try {
      const created = await onCreateCustom({
        name: trimmed.slice(0, FIELD_LIMITS.exerciseNameMax),
        primaryMuscle: customMuscle,
        equipment: customEquipment,
        category: customCategory,
        instructions: customInstructions.trim().slice(0, FIELD_LIMITS.instructionsMax),
      });
      setCustomName('');
      setCustomInstructions('');
      setShowCustomForm(false);
      onSelect(created);
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : 'Could not save exercise.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm sm:p-4">
      <div className="w-full sm:max-w-2xl max-h-[90vh] sm:max-h-[85vh] rounded-t-3xl sm:rounded-3xl bg-[#131519] border-t sm:border border-white/12 flex flex-col overflow-hidden">
        {/* Grab handle on mobile */}
        <div className="w-10 h-1.5 bg-white/15 rounded-full mx-auto mt-3 mb-1 sm:hidden shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-white/8 shrink-0">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#F4F5F7] leading-none">
              {showCustomForm ? 'New custom exercise' : 'Add exercise'}
            </h2>
            {!showCustomForm && (
              <p className="text-xs text-[#939AA8] mt-1 font-mono-num">
                {loading
                  ? 'Loading exercise library...'
                  : `${filtered.length} exercises available`}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCustomError(null);
                setShowCustomForm((prev) => !prev);
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/6 text-xs font-semibold text-[#F4F5F7] hover:bg-white/12 transition-colors whitespace-nowrap cursor-pointer"
            >
              {showCustomForm ? 'Back to library' : '+ Custom'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close exercise picker"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#939AA8] hover:text-[#F4F5F7] hover:bg-white/6 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {showCustomForm ? (
          <form
            onSubmit={(e) => void handleCreateCustomSubmit(e)}
            className="p-5 space-y-4 overflow-y-auto flex-1"
          >
            <div>
              <label className="block text-xs font-medium text-[#939AA8] mb-1.5">
                Exercise name
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                maxLength={FIELD_LIMITS.exerciseNameMax}
                placeholder="e.g., Cable Rear Delt Fly"
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#0A0B0D] border border-white/12 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8F135]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#939AA8] mb-1.5">
                  Primary muscle
                </label>
                <select
                  value={customMuscle}
                  onChange={(e) => setCustomMuscle(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl bg-[#0A0B0D] border border-white/12 text-sm text-[#F4F5F7] focus:outline-none focus:border-[#C8F135]"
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
                  value={customEquipment}
                  onChange={(e) => setCustomEquipment(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl bg-[#0A0B0D] border border-white/12 text-sm text-[#F4F5F7] focus:outline-none focus:border-[#C8F135]"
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
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl bg-[#0A0B0D] border border-white/12 text-sm text-[#F4F5F7] focus:outline-none focus:border-[#C8F135]"
                >
                  {['Strength', 'Stretching', 'Cardio', 'Plyometrics', 'Powerlifting'].map(
                    (cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#939AA8] mb-1.5">
                Form notes (optional)
              </label>
              <textarea
                value={customInstructions}
                onChange={(e) => setCustomInstructions(e.target.value)}
                maxLength={FIELD_LIMITS.instructionsMax}
                rows={3}
                placeholder="Key cues, seat height, grip width..."
                className="w-full px-4 py-3 rounded-xl bg-[#0A0B0D] border border-white/12 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8F135] resize-none"
              />
            </div>

            {customError && (
              <p className="text-xs text-rose-400">{customError}</p>
            )}

            <button
              type="submit"
              disabled={creating}
              className="w-full min-h-[48px] rounded-xl bg-[#C8F135] text-[#0A0B0D] text-sm font-semibold hover:bg-[#D4F755] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {creating ? 'Saving...' : 'Save & add to workout'}
            </button>
          </form>
        ) : (
          <>
            {/* Search & Filters */}
            <div className="px-5 pt-4 pb-3 space-y-3 border-b border-white/8 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-[#939AA8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setVisibleCount(40);
                  }}
                  placeholder="Search bench, squat, cable, biceps..."
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#0A0B0D] border border-white/12 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8F135]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  aria-label="Filter by muscle group"
                  value={muscle}
                  onChange={(e) => {
                    setMuscle(e.target.value);
                    setVisibleCount(40);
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
                    setVisibleCount(40);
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

            {/* List */}
            <div className="overflow-y-auto flex-1 divide-y divide-white/6">
              {loading ? (
                <div className="p-6 space-y-3">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="h-14 rounded-xl bg-white/5 animate-pulse"
                    />
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-sm text-[#939AA8]">
                    No exercises match your search.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomName(query.trim());
                      setShowCustomForm(true);
                    }}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#C8F135] text-[#0A0B0D] text-sm font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Create custom exercise
                  </button>
                </div>
              ) : (
                <>
                  {filtered.slice(0, visibleCount).map((item) => {
                    const isAdded = alreadySelectedIds?.has(item.id);
                    const isExpanded = expandedId === item.id;
                    return (
                      <div key={item.id} className="px-5 py-3">
                        <div className="flex items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(isExpanded ? null : item.id)
                            }
                            className="flex-1 min-w-0 text-left py-1 cursor-pointer"
                          >
                            <div className="text-sm font-semibold text-[#F4F5F7] truncate">
                              {item.name}
                            </div>
                            <div className="text-xs text-[#939AA8] mt-0.5 flex flex-wrap items-center gap-x-2">
                              <span>{item.primaryMuscle}</span>
                              <span aria-hidden="true">·</span>
                              <span>{item.equipment}</span>
                              {item.isCustom && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[#C8F135]">Custom</span>
                                </>
                              )}
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5 inline ml-1" />
                              ) : (
                                item.instructions.length > 0 && (
                                  <ChevronDown className="w-3.5 h-3.5 inline ml-1" />
                                )
                              )}
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => onSelect(item)}
                            className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                              isAdded
                                ? 'bg-white/8 text-[#C8F135] hover:bg-white/14'
                                : 'bg-[#C8F135] text-[#0A0B0D] hover:bg-[#D4F755]'
                            }`}
                          >
                            {isAdded ? 'Add again' : 'Add'}
                          </button>
                        </div>

                        {isExpanded && item.instructions.length > 0 && (
                          <ol className="mt-2.5 pl-4 space-y-1.5 text-xs text-[#B5BCC9] list-decimal leading-relaxed">
                            {item.instructions.slice(0, 5).map((step, idx) => (
                              <li key={idx}>{step}</li>
                            ))}
                          </ol>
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
                        Show more ({filtered.length - visibleCount} remaining)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
