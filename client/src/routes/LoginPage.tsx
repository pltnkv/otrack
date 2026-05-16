import { FormEvent, useState } from "react";
import { login } from "../api";

type Props = {
  onLoggedIn: () => void;
};

export function LoginPage({ onLoggedIn }: Props): JSX.Element {
  const [accessKey, setAccessKey] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setPending(true);
    setError("");

    try {
      await login(accessKey);
      onLoggedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="page login-page">
      <section className="panel login-panel">
        <h1>Personal Goals Tracker</h1>
        <form onSubmit={onSubmit}>
          <label htmlFor="accessKey">Access key</label>
          <input
            id="accessKey"
            type="password"
            value={accessKey}
            onChange={(event) => setAccessKey(event.target.value)}
            autoComplete="current-password"
            required
          />
          {error && <p className="error-text">{error}</p>}
          <button type="submit" disabled={pending}>
            {pending ? "Logging in..." : "Login"}
          </button>
        </form>
      </section>
    </main>
  );
}
