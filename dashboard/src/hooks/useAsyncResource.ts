import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "../api/client";

type State<T> = {
  data: T | null;
  loading: boolean;
  error: ApiError | null;
};

/**
 * Recarrega quan canvia `resourceKey` o es crida `refetch`.
 * `load` sempre usa la darrera referència (ref), sense bucles de dependències.
 */
export function useAsyncResource<T>(
  resourceKey: string,
  load: () => Promise<T>,
): State<T> & { refetch: () => void } {
  const loadRef = useRef(load);
  loadRef.current = load;

  const [tick, setTick] = useState(0);
  const [state, setState] = useState<State<T>>({
    data: null,
    loading: true,
    error: null,
  });

  const refetch = useCallback(() => {
    setTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));

    loadRef
      .current()
      .then((data) => {
        if (!cancelled) {
          setState({ data, loading: false, error: null });
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          const err =
            e instanceof ApiError
              ? e
              : new ApiError(0, "UNKNOWN", e instanceof Error ? e.message : String(e));
          setState({ data: null, loading: false, error: err });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [resourceKey, tick]);

  return { ...state, refetch };
}
