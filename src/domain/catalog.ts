import type { MuscleGroup } from './exercises';
import { tMaybe } from '../i18n';

/** A catalog entry as the API sends it (server/catalog.ts). */
export type CatalogEntry = {
  name: string;
  description: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: string | null;
  instructions: string[];
  tips: string[];
  images: { start?: string; peak?: string; main?: string };
  /** Catalog ids of similar exercises. */
  related: string[];
};

export const catalogImage = (name: string) => `/api/catalog/images/${name}`;
const file = (id: string) => `${id.replaceAll('_', '-')}.webp`;

// id → anatomical name; the short name is i18n `catalogMuscle.<id>`.
const MUSCLES: Record<string, string> = {
  abductors: 'Hip Abductors',
  adductors: 'Hip Adductors',
  anterior_deltoid: 'Anterior Deltoid',
  biceps_brachii: 'Biceps Brachii',
  brachialis: 'Brachialis',
  brachioradialis: 'Brachioradialis',
  erector_spinae: 'Erector Spinae',
  forearm_extensors: 'Wrist Extensor Muscles',
  forearm_flexors: 'Wrist Flexor Muscles',
  forearms: 'Forearm Muscles',
  gastrocnemius: 'Gastrocnemius',
  gluteus_maximus: 'Gluteus Maximus',
  gluteus_medius: 'Gluteus Medius',
  hamstrings: 'Hamstring Muscles',
  hip_flexors: 'Hip Flexor Muscles',
  infraspinatus_teres_minor: 'Infraspinatus and Teres Minor',
  lateral_deltoid: 'Lateral Deltoid',
  latissimus_dorsi: 'Latissimus Dorsi',
  obliques: 'Oblique Abdominals',
  pectoralis_major: 'Pectoralis Major',
  posterior_deltoid: 'Posterior Deltoid',
  quadratus_lumborum: 'Quadratus Lumborum',
  quadriceps: 'Quadriceps Femoris',
  rectus_abdominis: 'Rectus Abdominis',
  rhomboids: 'Rhomboid Muscles',
  serratus_anterior: 'Serratus Anterior',
  soleus: 'Soleus',
  supraspinatus: 'Supraspinatus',
  tibialis_anterior: 'Tibialis Anterior',
  transverse_abdominis: 'Transversus Abdominis',
  trapezius: 'Trapezius',
  triceps_brachii: 'Triceps Brachii',
};
/** Muscles the dataset names but has no picture for. */
const NO_MUSCLE_IMAGE = new Set(['forearms', 'quadratus_lumborum', 'supraspinatus']);

const titleCase = (id: string) => id.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

export function muscleInfo(id: string): { name: string; latin: string; image: string | null } {
  const name = tMaybe(`catalogMuscle.${id}`) ?? titleCase(id);
  return { name, latin: MUSCLES[id] ?? '', image: NO_MUSCLE_IMAGE.has(id) || !MUSCLES[id] ? null : catalogImage(`muscle-${file(id)}`) };
}

// Names are i18n `catalogEquip.<id>`; an id the dictionaries don't know shows in English title case.
export const equipmentInfo = (id: string) => ({
  name: tMaybe(`catalogEquip.${id}`) ?? titleCase(id),
  image: catalogImage(`equipment-${file(id)}`),
});

const GROUP_MUSCLE: Record<MuscleGroup, string | null> = {
  chest: 'pectoralis_major',
  back: 'latissimus_dorsi',
  shoulders: 'lateral_deltoid',
  biceps: 'biceps_brachii',
  triceps: 'triceps_brachii',
  legs: 'quadriceps',
  glutes: 'gluteus_maximus',
  core: 'rectus_abdominis',
  full_body: null,
  cardio: null,
};

/** The picture standing for a whole muscle group; null → draw an icon instead. */
export const muscleGroupImage = (group: MuscleGroup): string | null => {
  const muscle = GROUP_MUSCLE[group];
  return muscle && muscleInfo(muscle).image;
};
