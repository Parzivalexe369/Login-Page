import { useState } from "react";
import { supabase } from "../lib/supabase.js";
import { readable } from "../lib/messages.js";

export default function AccountPanel({ user, onSignedOut }) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleSignOut() {
    setBusy(true);
    const { error: signOutError } = await supabase.auth.signOut();
    setBusy(false);

    if (signOutError) return setError(readable(signOutError));
    onSignedOut();
  }

  return (
    <>
      <header className="card__head">
        <h1>You are in</h1>
        <p>Your session is active on this device.</p>
      </header>

      {error && <p className="status status--error" role="status">{error}</p>}

      <div className="account">
        <p className="account__label">Signed in as</p>
        <p className="account__email">{user?.email}</p>
        <button
          type="button"
          className={`submit${busy ? " is-busy" : ""}`}
          onClick={handleSignOut}
        >
          <span>{busy ? "Signing out" : "Sign out"}</span>
        </button>
      </div>
    </>
  );
}
