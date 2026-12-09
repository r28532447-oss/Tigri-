export interface StoredPhoneContacts {
  synced: boolean;
  names: string[];
  updatedAt: number;
}

const STORAGE_KEY = 'rajantigri_phone_contacts_v1';

interface NavigatorContactsManager {
  select: (
    properties: string[],
    options?: { multiple?: boolean }
  ) => Promise<Array<{ name?: string[] }>>;
  getProperties?: () => Promise<string[]>;
}

interface NavigatorWithContacts extends Navigator {
  contacts?: NavigatorContactsManager;
}

export function isPhoneContactPickerSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as NavigatorWithContacts;
  return Boolean(nav.contacts && typeof nav.contacts.select === 'function');
}

export function normalizeContactName(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function dedupeContactNames(names: string[]): string[] {
  const byNorm = new Map<string, string>();
  for (const raw of names) {
    const clean = raw.trim().replace(/\s+/g, ' ').slice(0, 60);
    const norm = normalizeContactName(clean);
    if (norm.length >= 2 && !byNorm.has(norm)) {
      byNorm.set(norm, clean);
    }
  }
  return Array.from(byNorm.values());
}

export function loadStoredPhoneContacts(): StoredPhoneContacts {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { synced: false, names: [], updatedAt: 0 };
    }
    const parsed = JSON.parse(raw) as Partial<StoredPhoneContacts>;
    const names = Array.isArray(parsed.names)
      ? dedupeContactNames(
          parsed.names.filter((x): x is string => typeof x === 'string')
        )
      : [];
    return {
      synced: Boolean(parsed.synced) || names.length > 0,
      names,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
    };
  } catch {
    return { synced: false, names: [], updatedAt: 0 };
  }
}

export function saveStoredPhoneContacts(
  data: StoredPhoneContacts
): StoredPhoneContacts {
  const clean: StoredPhoneContacts = {
    synced: data.synced,
    names: dedupeContactNames(data.names),
    updatedAt: data.updatedAt || Date.now(),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage errors
  }
  return clean;
}

export function clearStoredPhoneContacts(): StoredPhoneContacts {
  const empty: StoredPhoneContacts = {
    synced: false,
    names: [],
    updatedAt: 0,
  };
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return empty;
}

export async function pickPhoneContactsFromDevice(): Promise<{
  cancelled: boolean;
  pickedNames: string[];
}> {
  if (!isPhoneContactPickerSupported()) {
    throw new Error(
      'Is device ya browser me phone Contact Picker supported nahi hai.'
    );
  }

  const nav = navigator as NavigatorWithContacts;
  const results = await nav.contacts!.select(['name'], { multiple: true });

  const extracted: string[] = [];
  if (Array.isArray(results)) {
    for (const item of results) {
      if (Array.isArray(item.name)) {
        for (const n of item.name) {
          if (typeof n === 'string' && n.trim()) {
            extracted.push(n.trim());
          }
        }
      }
    }
  }

  const pickedNames = dedupeContactNames(extracted);
  return {
    cancelled: results.length === 0,
    pickedNames,
  };
}

export function doesPlayerMatchPhoneContacts(
  playerDisplayName: string,
  contactNames: string[]
): boolean {
  if (contactNames.length === 0) return false;
  const playerNorm = normalizeContactName(playerDisplayName);
  if (playerNorm.length < 2) return false;

  const pWords = playerNorm.split(' ').filter(Boolean);
  const pWordSet = new Set(pWords);

  for (const contact of contactNames) {
    const contactNorm = normalizeContactName(contact);
    if (contactNorm.length < 2) continue;

    if (playerNorm === contactNorm) return true;

    const cWords = contactNorm.split(' ').filter(Boolean);
    if (cWords.length === 1 && cWords[0].length >= 3 && pWordSet.has(cWords[0])) {
      return true;
    }
    if (pWords.length === 1 && pWords[0].length >= 3 && cWords.includes(pWords[0])) {
      return true;
    }

    if (cWords.length >= 2 && pWords.length >= 2) {
      const cWordSet = new Set(cWords);
      const shorter = cWords.length <= pWords.length ? cWords : pWords;
      const longerSet = cWords.length <= pWords.length ? pWordSet : cWordSet;
      if (shorter.every((w) => longerSet.has(w))) {
        return true;
      }
    }
  }

  return false;
}
