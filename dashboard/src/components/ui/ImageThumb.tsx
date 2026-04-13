import { useEffect, useState } from "react";
import { apiFetch } from "../../api/client";

type ThumbStatus = "loading" | "ready" | "error";

export function ImageThumb({
  imageId,
  alt,
}: {
  imageId: string;
  alt: string;
}) {
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<ThumbStatus>("loading");

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    setStatus("loading");
    setThumbUrl(null);

    void (async () => {
      try {
        const response = await apiFetch(`/images/${imageId}/file`);
        if (!response.ok) {
          throw new Error(`Thumbnail request failed with ${response.status}`);
        }
        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);

        if (cancelled) {
          URL.revokeObjectURL(objectUrl);
          return;
        }

        setThumbUrl(objectUrl);
        setStatus("ready");
      } catch {
        if (!cancelled) {
          setStatus("error");
        }
      }
    })();

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [imageId]);

  return (
    <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-md border border-slate-700 bg-slate-950">
      {status === "ready" && thumbUrl ? (
        <img alt={alt} className="h-full w-full object-cover" loading="lazy" src={thumbUrl} />
      ) : status === "error" ? (
        <span className="px-2 text-center text-[10px] uppercase tracking-wide text-slate-500">
          Sense vista
        </span>
      ) : (
        <span className="text-xs text-slate-500">...</span>
      )}
    </div>
  );
}
