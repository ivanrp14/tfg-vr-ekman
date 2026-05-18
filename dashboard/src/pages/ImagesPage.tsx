import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { ApiError, imagesApi } from "../api/client";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { ImageThumb } from "../components/ui/ImageThumb";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { useAsyncResource } from "../hooks/useAsyncResource";

const emotionOptions = [
  { value: "alegria", label: "Alegria" },
  { value: "tristesa", label: "Tristesa" },
  { value: "por", label: "Por" },
  { value: "enfado", label: "Enuig" },
  { value: "sorpresa", label: "Sorpresa" },
  { value: "fastig", label: "Fàstic" },
  { value: "neutral", label: "Neutral" },
] as const;

const fieldClassName =
  "mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-300/20";
const tagClassName =
  "rounded-full border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-300";

type UploadFormState = {
  codi: string;
  emocio: (typeof emotionOptions)[number]["value"];
  tipus: string;
  identitat: string;
  activa: boolean;
  file: File | null;
};

function makeEmptyUploadForm(): UploadFormState {
  return {
    codi: "",
    emocio: "alegria",
    tipus: "real",
    identitat: "",
    activa: true,
    file: null,
  };
}

function deriveCodeFromFilename(filename: string): string {
  return filename
    .replace(/\.[^.]+$/, "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toUpperCase();
}

export default function ImagesPage() {
  const [skip, setSkip] = useState(0);
  const [uploadForm, setUploadForm] = useState<UploadFormState>(() => makeEmptyUploadForm());
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<ApiError | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [patchError, setPatchError] = useState<ApiError | null>(null);
  const limit = 40;
  const listPath = `?skip=${skip}&limit=${limit}`;

  const stats = useAsyncResource("images-stats", () => imagesApi.stats());
  const list = useAsyncResource(`images:${listPath}`, () => imagesApi.list(listPath));

  useEffect(() => {
    if (!uploadForm.file) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(uploadForm.file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [uploadForm.file]);

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setUploadError(null);
    setUploadSuccess(null);
    setUploadForm((current) => ({
      ...current,
      file: selected,
      codi: current.codi || !selected ? current.codi : deriveCodeFromFilename(selected.name),
    }));
  }

  async function onUpload(event: FormEvent) {
    event.preventDefault();
    setUploadError(null);
    setUploadSuccess(null);

    if (!uploadForm.file) {
      setUploadError(
        new ApiError(0, "IMAGE_FILE_REQUIRED", "Selecciona una imatge abans de pujar-la."),
      );
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.set("file", uploadForm.file);
      formData.set("codi", uploadForm.codi.trim());
      formData.set("emocio", uploadForm.emocio);
      formData.set("tipus", uploadForm.tipus.trim());
      formData.set("identitat", uploadForm.identitat.trim());
      formData.set("activa", String(uploadForm.activa));

      const created = await imagesApi.create(formData);
      setUploadForm(makeEmptyUploadForm());
      setFileInputKey((current) => current + 1);
      setUploadSuccess(`Imatge ${created.codi} pujada correctament.`);
      stats.refetch();
      if (skip === 0) {
        list.refetch();
      } else {
        setSkip(0);
      }
    } catch (e) {
      setUploadError(e instanceof ApiError ? e : new ApiError(0, "UPLOAD_ERROR", String(e)));
    } finally {
      setUploading(false);
    }
  }

  async function toggleActive(id: string, current: boolean) {
    setPatchError(null);
    setBusyId(id);
    try {
      await imagesApi.patchActive(id, !current);
      list.refetch();
      stats.refetch();
    } catch (e) {
      setPatchError(e instanceof ApiError ? e : new ApiError(0, "PATCH_ERROR", String(e)));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Imatges de l'estímul"
        description="Puja imatges i etiqueta-les amb emoció, tipus i identitat abans d'usar-les a Unity."
      />

      <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,2fr),360px]">
        <Card title="Nova imatge">
          <form className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr),260px]" onSubmit={onUpload}>
            <div className="space-y-4">
              <label className="block text-xs font-medium text-slate-400">
                Fitxer
                <input
                  accept="image/*"
                  className={`${fieldClassName} file:mr-3 file:rounded-md file:border-0 file:bg-cyan-400 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-950`}
                  key={fileInputKey}
                  onChange={onFileChange}
                  type="file"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-400">
                  Codi
                  <input
                    className={fieldClassName}
                    maxLength={50}
                    onChange={(e) =>
                      setUploadForm((current) => ({ ...current, codi: e.target.value }))
                    }
                    required
                    value={uploadForm.codi}
                  />
                </label>
                <label className="block text-xs font-medium text-slate-400">
                  Emoció
                  <select
                    className={fieldClassName}
                    onChange={(e) =>
                      setUploadForm((current) => ({
                        ...current,
                        emocio: e.target.value as UploadFormState["emocio"],
                      }))
                    }
                    value={uploadForm.emocio}
                  >
                    {emotionOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-400">
                  Tipus
                  <input
                    className={fieldClassName}
                    maxLength={20}
                    onChange={(e) =>
                      setUploadForm((current) => ({ ...current, tipus: e.target.value }))
                    }
                    required
                    value={uploadForm.tipus}
                  />
                </label>
                <label className="block text-xs font-medium text-slate-400">
                  Identitat
                  <input
                    className={fieldClassName}
                    maxLength={50}
                    onChange={(e) =>
                      setUploadForm((current) => ({ ...current, identitat: e.target.value }))
                    }
                    placeholder="p. ex. actor_07"
                    value={uploadForm.identitat}
                  />
                </label>
              </div>

              <label className="flex items-center gap-3 rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-300">
                <input
                  checked={uploadForm.activa}
                  className="h-4 w-4 rounded border-slate-500 bg-slate-950 text-cyan-400"
                  onChange={(e) =>
                    setUploadForm((current) => ({ ...current, activa: e.target.checked }))
                  }
                  type="checkbox"
                />
                Activa per als següents trials
              </label>
            </div>

            <div className="rounded-lg border border-dashed border-slate-700 bg-slate-950/50 p-3">
              <div className="flex h-64 items-center justify-center overflow-hidden rounded-md border border-slate-800 bg-slate-950">
                {previewUrl ? (
                  <img
                    alt={uploadForm.codi || uploadForm.file?.name || "Vista prèvia"}
                    className="h-full w-full object-contain"
                    src={previewUrl}
                  />
                ) : (
                  <span className="px-4 text-center text-sm text-slate-500">
                    Selecciona una imatge per veure'n la vista prèvia.
                  </span>
                )}
              </div>
              <p className="mt-3 truncate text-xs text-slate-500">
                {uploadForm.file ? uploadForm.file.name : "Cap fitxer seleccionat."}
              </p>
            </div>

            <div className="space-y-3 lg:col-span-2">
              <ErrorAlert error={uploadError} />
              {uploadSuccess && (
                <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
                  {uploadSuccess}
                </div>
              )}
              <Button disabled={uploading} type="submit">
                {uploading ? "Pujant..." : "Pujar imatge"}
              </Button>
            </div>
          </form>
        </Card>

        <Card title="Estadístiques">
          {stats.loading && (
            <div className="flex justify-center py-4">
              <Spinner className="h-6 w-6" />
            </div>
          )}
          <ErrorAlert error={stats.error} onRetry={stats.refetch} />
          {stats.data && !stats.loading && (
            <div className="space-y-4">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Total</dt>
                  <dd className="font-semibold text-slate-100">{stats.data.total}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Actives</dt>
                  <dd className="text-emerald-300">{stats.data.active}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Inactives</dt>
                  <dd className="text-slate-400">{stats.data.inactive}</dd>
                </div>
              </dl>
              {(stats.data.by_emotion?.length ?? 0) > 0 && (
                <div className="flex flex-wrap gap-2">
                  {stats.data.by_emotion.map((row, i) => (
                    <span className={tagClassName} key={i}>
                      {((row.emocio ?? (row as { emotion?: string }).emotion) as string) ?? "?"}{" "}
                      ({(row.count ?? row.n) as number})
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </Card>
      </div>

      <div className="mt-5">
        <ErrorAlert error={patchError} />
      </div>

      {list.loading && (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      )}
      <ErrorAlert error={list.error} onRetry={list.refetch} />

      {list.data && !list.loading && (
        <div className="mt-5">
          <Card title={`Fitxers (${list.data.total})`}>
            {list.data.items.length === 0 ? (
              <EmptyState title="No hi ha imatges" hint="Puja la primera des d'aquest mateix panell." />
            ) : (
              <>
                <div className="overflow-x-auto scrollbar-thin">
                  <table className="w-full min-w-[860px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-800 text-xs uppercase text-slate-500">
                        <th className="py-2 pr-3">Vista</th>
                        <th className="py-2 pr-3">Codi</th>
                        <th className="py-2 pr-3">Etiquetes</th>
                        <th className="py-2 pr-3">Fitxer</th>
                        <th className="py-2 pr-3">Activa</th>
                        <th className="py-2 pr-3 text-right">Acció</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {list.data.items.map((img) => (
                        <tr key={img.id} className="align-top">
                          <td className="py-2 pr-3">
                            <ImageThumb alt={img.codi} imageId={img.id} />
                          </td>
                          <td className="py-2 pr-3 font-medium text-slate-200">{img.codi}</td>
                          <td className="py-2 pr-3">
                            <div className="flex flex-wrap gap-2">
                              <span className={tagClassName}>{img.emocio}</span>
                              <span className={tagClassName}>{img.tipus}</span>
                              <span className={tagClassName}>
                                {img.identitat ? img.identitat : "sense identitat"}
                              </span>
                            </div>
                          </td>
                          <td className="py-2 pr-3 font-mono text-xs text-slate-500">
                            {img.ruta_fitxer}
                          </td>
                          <td className="py-2 pr-3">
                            <span
                              className={
                                img.activa ? "text-emerald-400" : "text-slate-500 line-through"
                              }
                            >
                              {img.activa ? "Sí" : "No"}
                            </span>
                          </td>
                          <td className="py-2 text-right">
                            <Button
                              className="text-xs"
                              disabled={busyId === img.id}
                              onClick={() => void toggleActive(img.id, img.activa)}
                              type="button"
                              variant="secondary"
                            >
                              {busyId === img.id ? "..." : img.activa ? "Desactivar" : "Activar"}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <Button
                    disabled={skip <= 0}
                    onClick={() => setSkip((s) => Math.max(0, s - limit))}
                    type="button"
                    variant="secondary"
                  >
                    Anterior
                  </Button>
                  <span className="text-xs text-slate-500">
                    {skip + 1}-{Math.min(skip + limit, list.data.total)} de {list.data.total}
                  </span>
                  <Button
                    disabled={skip + limit >= list.data.total}
                    onClick={() => setSkip((s) => s + limit)}
                    type="button"
                    variant="secondary"
                  >
                    Següent
                  </Button>
                </div>
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
