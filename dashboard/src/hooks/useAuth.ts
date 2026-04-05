import { useCallback, useMemo, useState } from "react";
import { apiFetch, getApiBase, parseResponseError } from "../api/client";
import type { TokenPair } from "../types/api";
import { clearTokens, getRefreshToken, setTokens } from "../utils/tokens";

export function useAuth() {
  const [ready, setReady] = useState(!!getRefreshToken());

  const login = useCallback(async (username: string, password: string) => {
    const base = getApiBase();
    const url = base ? `${base}/auth/login` : "/auth/login";
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!r.ok) {
      throw await parseResponseError(r);
    }
    const data = (await r.json()) as TokenPair;
    setTokens(data.access_token, data.refresh_token);
    setReady(true);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      /* ignore network errors on logout */
    }
    clearTokens();
    setReady(false);
  }, []);

  return useMemo(() => ({ ready, login, logout }), [ready, login, logout]);
}
