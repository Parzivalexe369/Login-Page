import { useEffect, useState } from "react";
import { supabase, configError } from "./lib/supabase.js";
import AuthCard from "./components/AuthCard.jsx";
import AccountPanel from "./components/AccountPanel.jsx";

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (configError) {
      setChecking(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setChecking(false);
    });

    /* Keeps the view honest if the session is refreshed, expires, or is
       changed in another tab. */
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <main className="page">
      <div
        className="photo"
        role="img"
        aria-label="Close-up of a person's eye framed by a large tropical leaf"
      />
      <div className="scrim" aria-hidden="true" />

      {/* Held back until the session check resolves, so the card never
          flashes the wrong view. Its entrance animation covers the wait. */}
      {!checking && (
        <section className="card">
          {user ? (
            <AccountPanel user={user} onSignedOut={() => setUser(null)} />
          ) : (
            <AuthCard onSignedIn={setUser} />
          )}
        </section>
      )}
    </main>
  );
}
