import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const configError =
  !url || !key
    ? "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env, then restart the dev server."
    : null;

/* "Remember me" decides whether the session outlives the tab. Supabase only
   accepts a storage adapter when the client is created, so this one proxies to
   localStorage or sessionStorage on every call and keeps its own flag in
   localStorage so the choice survives a reload. */
const REMEMBER_KEY = "sb-remember";

let persistent = true;
try {
  persistent = localStorage.getItem(REMEMBER_KEY) !== "false";
} catch {
  /* storage unavailable */
}

export function setRemember(value) {
  persistent = Boolean(value);
  try {
    localStorage.setItem(REMEMBER_KEY, persistent ? "true" : "false");
  } catch {
    /* storage unavailable */
  }
}

export function isRemembered() {
  return persistent;
}

const storage = {
  getItem(name) {
    try {
      return (persistent ? localStorage : sessionStorage).getItem(name);
    } catch {
      return null;
    }
  },
  setItem(name, value) {
    try {
      (persistent ? localStorage : sessionStorage).setItem(name, value);
    } catch {
      /* storage unavailable */
    }
  },
  removeItem(name) {
    /* Clear both, so flipping the checkbox never strands an old session. */
    try {
      localStorage.removeItem(name);
    } catch {
      /* storage unavailable */
    }
    try {
      sessionStorage.removeItem(name);
    } catch {
      /* storage unavailable */
    }
  }
};

export const supabase = configError
  ? null
  : createClient(url, key, {
      auth: {
        storage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });

/* Confirmation and reset links need somewhere real to return to. */
export function redirectTo() {
  const { origin, pathname } = window.location;
  return origin?.startsWith("http") ? origin + pathname : undefined;
}
