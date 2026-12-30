import type { ExerciseCatalogItem } from '../types';

const EXERCISE_DB_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
const CACHE_KEY = 'lifttracker_exercise_db_v1';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

interface RawExerciseRecord {
  id: string;
  name: string;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  equipment?: string | null;
  category?: string | null;
  level?: string | null;
  instructions?: string[];
}

function titleCase(value: string): string {
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
}

export const FALLBACK_EXERCISES: ExerciseCatalogItem[] = [
  { id: 'Barbell_Bench_Press_-_Medium_Grip', name: 'Barbell Bench Press', primaryMuscle: 'Chest', secondaryMuscles: ['Shoulders', 'Triceps'], equipment: 'Barbell', category: 'Strength', level: 'Intermediate', instructions: ['Lie flat on the bench with eyes under the bar.', 'Lower the bar under control to your mid-chest.', 'Press upward firmly while keeping feet planted.'] },
  { id: 'Incline_Dumbbell_Press', name: 'Incline Dumbbell Press', primaryMuscle: 'Chest', secondaryMuscles: ['Shoulders', 'Triceps'], equipment: 'Dumbbell', category: 'Strength', level: 'Intermediate', instructions: ['Set the bench to 30 degrees.', 'Press dumbbells above your upper chest until arms extend.', 'Lower with elbows slightly tucked.'] },
  { id: 'Cable_Crossover', name: 'Cable Crossover', primaryMuscle: 'Chest', secondaryMuscles: ['Shoulders'], equipment: 'Cable', category: 'Strength', level: 'Beginner', instructions: ['Stand centered between dual high pulleys.', 'Bring handles together in a smooth arc across your chest.', 'Return slowly to full stretch.'] },
  { id: 'Push_Ups', name: 'Push-Ups', primaryMuscle: 'Chest', secondaryMuscles: ['Shoulders', 'Triceps', 'Abdominals'], equipment: 'Body Only', category: 'Strength', level: 'Beginner', instructions: ['Start in a straight-body plank position.', 'Lower your chest until just above the floor.', 'Push back to full arm extension.'] },
  { id: 'Chest_Dip', name: 'Chest Dip', primaryMuscle: 'Chest', secondaryMuscles: ['Triceps', 'Shoulders'], equipment: 'Body Only', category: 'Strength', level: 'Intermediate', instructions: ['Lean slightly forward on parallel bars.', 'Lower until shoulders dip slightly below elbows.', 'Drive up smoothly to lockout.'] },
  { id: 'Barbell_Full_Squat', name: 'Barbell Back Squat', primaryMuscle: 'Quadriceps', secondaryMuscles: ['Glutes', 'Hamstrings', 'Lower Back'], equipment: 'Barbell', category: 'Strength', level: 'Intermediate', instructions: ['Rest bar securely across your upper back.', 'Brace core and descend by pushing hips back and bending knees.', 'Drive through mid-foot to stand tall.'] },
  { id: 'Leg_Press', name: 'Leg Press', primaryMuscle: 'Quadriceps', secondaryMuscles: ['Glutes', 'Hamstrings'], equipment: 'Machine', category: 'Strength', level: 'Beginner', instructions: ['Place feet shoulder-width apart on the sled.', 'Lower the platform smoothly while keeping lower back flat.', 'Press back up without locking knees sharply.'] },
  { id: 'Dumbbell_Walking_Lunge', name: 'Walking Lunges', primaryMuscle: 'Quadriceps', secondaryMuscles: ['Glutes', 'Hamstrings'], equipment: 'Dumbbell', category: 'Strength', level: 'Intermediate', instructions: ['Hold dumbbells at your sides and step forward.', 'Drop back knee gently toward the floor.', 'Drive forward through front heel into the next step.'] },
  { id: 'Leg_Extensions', name: 'Leg Extensions', primaryMuscle: 'Quadriceps', secondaryMuscles: [], equipment: 'Machine', category: 'Strength', level: 'Beginner', instructions: ['Align knee joint with the machine pivot.', 'Extend legs smoothly to full contraction.', 'Lower slowly back to starting angle.'] },
  { id: 'Romanian_Deadlift', name: 'Romanian Deadlift', primaryMuscle: 'Hamstrings', secondaryMuscles: ['Glutes', 'Lower Back'], equipment: 'Barbell', category: 'Strength', level: 'Intermediate', instructions: ['Keep knees softly bent and spine neutral.', 'Hinge hips backward dragging bar close to legs.', 'Drive hips forward to return upright.'] },
  { id: 'Lying_Leg_Curls', name: 'Lying Leg Curls', primaryMuscle: 'Hamstrings', secondaryMuscles: ['Calves'], equipment: 'Machine', category: 'Strength', level: 'Beginner', instructions: ['Keep hips pressed gently into the pad.', 'Curl heels toward glutes with a brief squeeze.', 'Lower under steady control.'] },
  { id: 'Barbell_Hip_Thrust', name: 'Barbell Hip Thrust', primaryMuscle: 'Glutes', secondaryMuscles: ['Hamstrings'], equipment: 'Barbell', category: 'Strength', level: 'Intermediate', instructions: ['Rest upper back against a bench with barbell over hips.', 'Drive heels into the floor to elevate hips to horizontal.', 'Pause briefly at the top and lower smoothly.'] },
  { id: 'Standing_Calf_Raises', name: 'Standing Calf Raise', primaryMuscle: 'Calves', secondaryMuscles: [], equipment: 'Machine', category: 'Strength', level: 'Beginner', instructions: ['Let heels drop for a gentle stretch at the bottom.', 'Press up onto the balls of your feet.', 'Hold at top contraction for one second.'] },
  { id: 'Barbell_Deadlift', name: 'Barbell Deadlift', primaryMuscle: 'Lower Back', secondaryMuscles: ['Glutes', 'Hamstrings', 'Forearms'], equipment: 'Barbell', category: 'Strength', level: 'Intermediate', instructions: ['Stand with bar over mid-foot and grip just outside knees.', 'Brace core, flatten back, and drive floor away.', 'Stand tall without hyperextending at the top.'] },
  { id: 'Pullups', name: 'Pull-Ups', primaryMuscle: 'Lats', secondaryMuscles: ['Biceps', 'Middle Back'], equipment: 'Body Only', category: 'Strength', level: 'Intermediate', instructions: ['Hang from the bar with an overhand grip slightly wider than shoulders.', 'Pull chest toward the bar by driving elbows down.', 'Lower to full dead hang with control.'] },
  { id: 'Wide-Grip_Lat_Pulldown', name: 'Lat Pulldown', primaryMuscle: 'Lats', secondaryMuscles: ['Biceps', 'Middle Back'], equipment: 'Cable', category: 'Strength', level: 'Beginner', instructions: ['Anchor thighs snugly beneath the pad.', 'Pull bar smoothly to your upper chest.', 'Return overhead maintaining slight torso lean.'] },
  { id: 'Bent_Over_Barbell_Row', name: 'Bent-Over Barbell Row', primaryMuscle: 'Middle Back', secondaryMuscles: ['Lats', 'Biceps', 'Lower Back'], equipment: 'Barbell', category: 'Strength', level: 'Intermediate', instructions: ['Hinge forward around 45 degrees with flat back.', 'Row bar into your lower ribs squeezing shoulder blades.', 'Lower arms fully without dropping torso angle.'] },
  { id: 'Seated_Cable_Rows', name: 'Seated Cable Row', primaryMuscle: 'Middle Back', secondaryMuscles: ['Lats', 'Biceps'], equipment: 'Cable', category: 'Strength', level: 'Beginner', instructions: ['Sit tall with chest lifted and soft knees.', 'Pull handle to lower abdomen drawing elbows back.', 'Extend arms forward smoothly without rounding lower back.'] },
  { id: 'One-Arm_Dumbbell_Row', name: 'One-Arm Dumbbell Row', primaryMuscle: 'Middle Back', secondaryMuscles: ['Lats', 'Biceps'], equipment: 'Dumbbell', category: 'Strength', level: 'Beginner', instructions: ['Brace one hand and knee on a flat bench.', 'Pull dumbbell toward your hip pocket.', 'Lower until shoulder blade stretches gently.'] },
  { id: 'Face_Pull', name: 'Cable Face Pull', primaryMuscle: 'Shoulders', secondaryMuscles: ['Middle Back', 'Traps'], equipment: 'Cable', category: 'Strength', level: 'Beginner', instructions: ['Set rope attachment at upper chest height.', 'Pull rope toward forehead separating handles outward.', 'Pause briefly to engage rear delts.'] },
  { id: 'Standing_Military_Press', name: 'Overhead Barbell Press', primaryMuscle: 'Shoulders', secondaryMuscles: ['Triceps'], equipment: 'Barbell', category: 'Strength', level: 'Intermediate', instructions: ['Hold bar at upper chest just outside shoulders.', 'Press vertically overhead locking elbows above mid-foot.', 'Lower smoothly back to collarbone height.'] },
  { id: 'Dumbbell_Shoulder_Press', name: 'Seated Dumbbell Press', primaryMuscle: 'Shoulders', secondaryMuscles: ['Triceps'], equipment: 'Dumbbell', category: 'Strength', level: 'Beginner', instructions: ['Sit upright with back supported.', 'Press dumbbells overhead until arms nearly lock out.', 'Lower to ear level under control.'] },
  { id: 'Side_Lateral_Raise', name: 'Dumbbell Lateral Raise', primaryMuscle: 'Shoulders', secondaryMuscles: [], equipment: 'Dumbbell', category: 'Strength', level: 'Beginner', instructions: ['Keep a slight bend in both elbows.', 'Raise dumbbells out to shoulder height.', 'Lower slowly resisting gravity.'] },
  { id: 'Dumbbell_Shrug', name: 'Dumbbell Shrug', primaryMuscle: 'Traps', secondaryMuscles: [], equipment: 'Dumbbell', category: 'Strength', level: 'Beginner', instructions: ['Hold heavy dumbbells at your sides.', 'Elevate shoulders straight toward your ears.', 'Pause briefly before lowering slowly.'] },
  { id: 'Barbell_Curl', name: 'Barbell Curl', primaryMuscle: 'Biceps', secondaryMuscles: ['Forearms'], equipment: 'Barbell', category: 'Strength', level: 'Beginner', instructions: ['Stand tall with elbows pinned at sides.', 'Curl bar upward without swinging torso.', 'Lower evenly back to thighs.'] },
  { id: 'Dumbbell_Alternate_Bicep_Curl', name: 'Alternating Dumbbell Curl', primaryMuscle: 'Biceps', secondaryMuscles: ['Forearms'], equipment: 'Dumbbell', category: 'Strength', level: 'Beginner', instructions: ['Rotate palm upward as you curl each dumbbell.', 'Squeeze bicep at top contraction.', 'Control descent before switching arms.'] },
  { id: 'Hammer_Curls', name: 'Hammer Curls', primaryMuscle: 'Biceps', secondaryMuscles: ['Forearms'], equipment: 'Dumbbell', category: 'Strength', level: 'Beginner', instructions: ['Keep palms facing each other throughout.', 'Curl straight up toward shoulders.', 'Lower steadily to full stretch.'] },
  { id: 'Triceps_Pushdown_-_Rope_Attachment', name: 'Rope Triceps Pushdown', primaryMuscle: 'Triceps', secondaryMuscles: [], equipment: 'Cable', category: 'Strength', level: 'Beginner', instructions: ['Keep upper arms glued beside your ribs.', 'Extend forearms downward spreading rope ends outward.', 'Return smoothly to elbow bend slightly above 90 degrees.'] },
  { id: 'EZ-Bar_Skullcrusher', name: 'EZ-Bar Skullcrusher', primaryMuscle: 'Triceps', secondaryMuscles: [], equipment: 'E-Z Curl Bar', category: 'Strength', level: 'Intermediate', instructions: ['Lie flat with bar pressed above chest.', 'Bend elbows smoothly lowering bar behind forehead.', 'Extend triceps back to starting lockout.'] },
  { id: 'Dips_-_Triceps_Version', name: 'Parallel Bar Triceps Dip', primaryMuscle: 'Triceps', secondaryMuscles: ['Chest', 'Shoulders'], equipment: 'Body Only', category: 'Strength', level: 'Intermediate', instructions: ['Stay upright between parallel bars.', 'Lower until elbows reach 90 degrees.', 'Press back up forcefully.'] },
  { id: 'Plank', name: 'Plank', primaryMuscle: 'Abdominals', secondaryMuscles: ['Lower Back'], equipment: 'Body Only', category: 'Strength', level: 'Beginner', instructions: ['Support body on forearms and toes in a straight line.', 'Brace core and squeeze glutes.', 'Hold steady breathing evenly.'] },
  { id: 'Hanging_Leg_Raise', name: 'Hanging Leg Raise', primaryMuscle: 'Abdominals', secondaryMuscles: ['Forearms'], equipment: 'Body Only', category: 'Strength', level: 'Intermediate', instructions: ['Hang steadily from a pull-up bar.', 'Curl pelvis and raise legs upward with minimal swing.', 'Lower slowly to vertical.'] },
  { id: 'Cable_Crunch', name: 'Kneeling Cable Crunch', primaryMuscle: 'Abdominals', secondaryMuscles: [], equipment: 'Cable', category: 'Strength', level: 'Beginner', instructions: ['Kneel holding rope handles beside your head.', 'Flex spine curling elbows toward thighs.', 'Rise smoothly keeping hips still.'] },
  { id: 'Russian_Twist', name: 'Russian Twist', primaryMuscle: 'Abdominals', secondaryMuscles: [], equipment: 'Body Only', category: 'Strength', level: 'Beginner', instructions: ['Lean back slightly keeping spine neutral.', 'Rotate torso side to side under control.', 'Keep hips steady throughout the movement.'] },
  { id: 'Bulgarian_Split_Squat', name: 'Bulgarian Split Squat', primaryMuscle: 'Quadriceps', secondaryMuscles: ['Glutes', 'Hamstrings'], equipment: 'Dumbbell', category: 'Strength', level: 'Intermediate', instructions: ['Elevate rear foot on a bench behind you.', 'Lower straight down until front thigh hits parallel.', 'Drive through front heel back to standing.'] },
  { id: 'Goblet_Squat', name: 'Goblet Squat', primaryMuscle: 'Quadriceps', secondaryMuscles: ['Glutes', 'Abdominals'], equipment: 'Kettlebell', category: 'Strength', level: 'Beginner', instructions: ['Hold dumbbell or kettlebell tight against chest.', 'Sit hips cleanly between your knees.', 'Stand tall squeezing glutes at top.'] },
  { id: 'Kettlebell_Swing', name: 'Kettlebell Swing', primaryMuscle: 'Hamstrings', secondaryMuscles: ['Glutes', 'Lower Back', 'Shoulders'], equipment: 'Kettlebell', category: 'Strength', level: 'Intermediate', instructions: ['Hinge hips sharply sending kettlebell back between legs.', 'Snap hips forward launching bell to chest height.', 'Keep arms relaxed and spine flat.'] },
  { id: 'Farmers_Walk', name: "Farmer's Walk", primaryMuscle: 'Forearms', secondaryMuscles: ['Traps', 'Abdominals'], equipment: 'Dumbbell', category: 'Strength', level: 'Beginner', instructions: ['Pick up heavy weights with braced core.', 'Walk briskly with tall posture and steady shoulders.', 'Set down safely with flat back.'] },
  { id: 'Flat_Bench_Cable_Flyes', name: 'Dumbbell Chest Fly', primaryMuscle: 'Chest', secondaryMuscles: ['Shoulders'], equipment: 'Dumbbell', category: 'Strength', level: 'Beginner', instructions: ['Maintain soft bend in elbows on a flat bench.', 'Open arms wide until chest stretches gently.', 'Bring dumbbells together in an arc above chest.'] },
  { id: 'Dumbbell_Bench_Press', name: 'Dumbbell Bench Press', primaryMuscle: 'Chest', secondaryMuscles: ['Shoulders', 'Triceps'], equipment: 'Dumbbell', category: 'Strength', level: 'Beginner', instructions: ['Press dumbbells overhead from chest level.', 'Lower slowly to full comfortable depth.', 'Keep shoulder blades tucked into the bench.'] },
];

export interface CatalogLoadResult {
  items: ExerciseCatalogItem[];
  source: 'remote' | 'cache' | 'fallback';
}

function normalizeRecords(records: RawExerciseRecord[]): ExerciseCatalogItem[] {
  return records
    .filter((rec) => rec && typeof rec.id === 'string' && typeof rec.name === 'string')
    .map((rec) => ({
      id: rec.id,
      name: rec.name.trim(),
      primaryMuscle: rec.primaryMuscles?.[0]
        ? titleCase(rec.primaryMuscles[0])
        : 'Full Body',
      secondaryMuscles: (rec.secondaryMuscles || []).map(titleCase),
      equipment: rec.equipment ? titleCase(rec.equipment) : 'Body Only',
      category: rec.category ? titleCase(rec.category) : 'Strength',
      level: rec.level ? titleCase(rec.level) : 'All Levels',
      instructions: Array.isArray(rec.instructions) ? rec.instructions : [],
    }));
}

export async function loadExerciseCatalog(): Promise<CatalogLoadResult> {
  // 1. Check fresh local cache first for zero-latency gym loads
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { savedAt: number; items: ExerciseCatalogItem[] };
      if (
        Array.isArray(parsed.items) &&
        parsed.items.length > 50 &&
        Date.now() - parsed.savedAt < CACHE_TTL_MS
      ) {
        return { items: parsed.items, source: 'cache' };
      }
    }
  } catch {
    // Ignore storage read errors
  }

  // 2. Fetch full 800+ public-domain exercise database (no API key needed)
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 9000);
    const response = await fetch(EXERCISE_DB_URL, { signal: controller.signal });
    window.clearTimeout(timer);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const json = (await response.json()) as RawExerciseRecord[];
    const items = normalizeRecords(json);
    if (items.length > 50) {
      try {
        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({ savedAt: Date.now(), items })
        );
      } catch {
        // Ignore quota errors on very constrained devices
      }
      return { items, source: 'remote' };
    }
  } catch {
    // Fall back to stale cache if present, then bundled list
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { items: ExerciseCatalogItem[] };
        if (Array.isArray(parsed.items) && parsed.items.length > 50) {
          return { items: parsed.items, source: 'cache' };
        }
      }
    } catch {
      // Ignore
    }
  }

  return { items: FALLBACK_EXERCISES, source: 'fallback' };
}

export const MUSCLE_GROUPS = [
  'All',
  'Chest',
  'Lats',
  'Middle Back',
  'Lower Back',
  'Shoulders',
  'Quadriceps',
  'Hamstrings',
  'Glutes',
  'Biceps',
  'Triceps',
  'Calves',
  'Abdominals',
  'Forearms',
  'Traps',
] as const;

export const EQUIPMENT_OPTIONS = [
  'All',
  'Barbell',
  'Dumbbell',
  'Cable',
  'Machine',
  'Body Only',
  'Kettlebell',
  'Bands',
  'E-Z Curl Bar',
  'Other',
] as const;
