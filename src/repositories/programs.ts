import { api, isNetworkError } from '../api/client';
import { activeProgram, BUILTIN_PROGRAMS, mergePrograms, type Program, type UserProgram, type UserTemplate } from '../domain/programs';

type Saved = { programs: UserProgram[]; templates: UserTemplate[]; activeProgram: string | null };
export type Library = { programs: Program[]; active: Program };

// The last server answer stays on the device, so a workout can be started from a template offline.
const KEY = 'ttp:programs.v2';

function onDevice(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Saved;
  } catch {
    // unreadable: built-ins only
  }
  return { programs: [], templates: [], activeProgram: null };
}

function library(saved: Saved): Library {
  const programs = mergePrograms(BUILTIN_PROGRAMS, saved.programs, saved.templates);
  return { programs, active: activeProgram(programs, saved.activeProgram) };
}

export const programsOnDevice = (): Library => library(onDevice());

export async function getPrograms(): Promise<Library> {
  try {
    const saved = await api<Saved>('GET', '/programs');
    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
    } catch {
      /* storage full: offline shows the older copy */
    }
    return library(saved);
  } catch (e) {
    if (!isNetworkError(e)) throw e;
    return programsOnDevice();
  }
}

/** On logout: the next account must not see this one's programs. */
export function forgetPrograms() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export const setActiveProgram = (programId: string) => api('PUT', '/programs/active', { programId });
export const saveProgram = (id: string, name: string) => api('PUT', `/programs/${id}`, { name });
export const deleteProgram = (id: string) => api('DELETE', `/programs/${id}`);
export const saveTemplate = ({ id, programId, name, slots }: UserTemplate) =>
  api('PUT', `/programs/templates/${id}`, { programId, name, slots });
/** Removes a user template, or the user's changes to a built-in one. */
export const deleteTemplate = (id: string) => api('DELETE', `/programs/templates/${id}`);
