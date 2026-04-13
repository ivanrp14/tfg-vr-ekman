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
  { value: "enfado", label: "Enfado" },
  { value: "sorpresa", label: "Sorpresa" },
  { value: "fastig", label: "Fastig" },
  { value: "neutral", label: "Neutral" },
] as const;

const fieldClassName =
  "mt-1 w-full rounded-md border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100";
const tagClassName =
  "rounded-full border border-slate-700 bg-slate-950/80 px-2 py-1 text-xs text-slate-300";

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
  const limit = 40;
  const listPath = `?skip=${skip}&limit=${limit}`;

  const stats = useAsyncResource("images-stats", () => imagesApi.stats());
  const list = useAsyncResource(`images:${listPath}`, () => imagesApi.list(listPath));

  const [busyId, setBusyId] = useState<string | null>(null);
  const [patchError, setPatchError] = useState<ApiError | null>(null);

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
        new ApiError(0, "IMAGE_FILE_REQUIRED", "Selecciona una imagen antes de subirla."),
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
        title="Imatges de l'estimul"
        description="Puja noves imatges des del panell i etiqueta-les amb emocio, tipus i identitat abans d'usar-les a Unity."
      />

      <div className="mb-6 grid gap-4 xl:grid-cols-[minmax(0,2fr),360px]">
        <Card
          title="Nova imatge"
          subtitle="El codi identifica la imatge; emocio, tipus i identitat funcionen com a etiquetes de catalogacio."
        >
          <form className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr),280px]" onSubmit={onUpload}>
            <div className="space-y-4">
              <label className="block text-xs font-medium text-slate-400">
                Fitxer
                <input
                  accept="image/*"
                  className={`${fieldClassName} file:mr-3 file:rounded-md file:border-0 file:bg-indigo-600 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white`}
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
                  Emocio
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

              <label className="flex items-center gap-3 rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-300">
                <input
                  checked={uploadForm.activa}
                  className="h-4 w-4 rounded border-slate-500 bg-slate-950 text-indigo-500"
                  onChange={(e) =>
                    setUploadForm((current) => ({ ...current, activa: e.target.checked }))
                  }
                  type="checkbox"
                />
                Deixar activa per als seguents trials
              </label>
            </div>

            <div className="rounded-lg border border-dashed border-slate-700 bg-slate-950/50 p-4">
              <div className="flex h-full min-h-64 flex-col">
                <div className="flex-1 overflow-hidden rounded-md border border-slate-800 bg-slate-950">
                  {previewUrl ? (
                    <img
                      alt={uploadForm.codi || uploadForm.file?.name || "Vista previa"}
                      className="h-full w-full object-contain"
                      src={previewUrl}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center px-4 text-center text-sm text-slate-500">
                      Selecciona una imatge per veure'n la vista previa.
                    </div>
                  )}
                </div>
                <div className="mt-3 space-y-1 text-xs text-slate-500">
                  <p>{uploadForm.file ? uploadForm.file.name : "Cap fitxer seleccionat."}</p>
                  <p>
                    {uploadForm.file
                      ? `${Math.max(1, Math.round(uploadForm.file.size / 1024))} KB`
                      : "La imatge es guardara al servidor i estara disponible a traves de l'API."}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2">
              <ErrorAlert error={uploadError} />
              {uploadSuccess && (
                <div className="rounded-md border border-emerald-800/80 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-100">
                  {uploadSuccess}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 lg:col-span-2">
              <Button disabled={uploading} type="submit">
                {uploading ? "Pujant..." : "Pujar imatge"}
              </Button>
              <span className="text-xs text-slate-500">
                El dashboard puja el fitxer i crea el registre a la base de dades en un sol pas.
              </span>
            </div>
          </form>
        </Card>

        <Card title="Estadistiques">
          {stats.loading && (
            <div className="flex justify-center py-4">
              <Spinner className="h-6 w-6" />
            </div>
          )}
          <ErrorAlert error={stats.error} onRetry={stats.refetch} />
          {stats.data && !stats.loading && (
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
          )}
        </Card>
      </div>

      <div className="mb-6">
        <Card title="Per emocio" subtitle="Resum rapid del cataleg actual">
          {stats.data && stats.data.by_emotion?.length ? (
            <ul className="flex flex-wrap gap-2 text-xs">
              {stats.data.by_emotion.map((row, i) => (
                <li
                  key={i}
                  className="rounded-md border border-slate-700 bg-slate-950/80 px-2 py-1 text-slate-300"
                >
                  {((row.emocio ?? (row as { emotion?: string }).emotion) as string) ?? "?"}{" "}
                  <span className="text-slate-500">({(row.count ?? row.n) as number})</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Sense desglossament.</p>
          )}
        </Card>
      </div>

      <ErrorAlert error={patchError} />

      {list.loading && (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      )}
      <ErrorAlert error={list.error} onRetry={list.refetch} />

      {list.data && !list.loading && (
        <Card title={`Fitxers (${list.data.total})`}>
          {list.data.items.length === 0 ? (
            <EmptyState title="No hi ha imatges" hint="Puja la primera des d'aquest mateix panell." />
          ) : (
            <>
              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-700 text-xs uppercase text-slate-500">
                      <th className="py-2 pr-3">Vista</th>
                      <th className="py-2 pr-3">Codi</th>
                      <th className="py-2 pr-3">Etiquetes</th>
                      <th className="py-2 pr-3">Fitxer</th>
                      <th className="py-2 pr-3">Activa</th>
                      <th className="py-2 pr-3 text-right">Accio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.data.items.map((img) => (
                      <tr key={img.id} className="border-b border-slate-800/80 align-top">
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
                            {img.activa ? "Si" : "No"}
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
                  Seguent
                </Button>
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  );

  /*
  return (
    <div>
      <PageHeader
        title="Imatges de l’estímul"
        description="Catàleg servit per l’API; l’activació condiciona els trials nous a Unity."
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card title="Estadístiques">
          {stats.loading && (
            <div className="flex justify-center py-4">
              <Spinner className="h-6 w-6" />
            </div>
          )}
          <ErrorAlert error={stats.error} onRetry={stats.refetch} />
          {stats.data && !stats.loading && (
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
          )}
        </Card>
        <Card title="Per emoció" subtitle="Resum ràpid" className="lg:col-span-2">
          {stats.data && stats.data.by_emotion?.length ? (
            <ul className="flex flex-wrap gap-2 text-xs">
              {stats.data.by_emotion.map((row, i) => (
                <li
                  key={i}
                  className="rounded-md border border-slate-700 bg-slate-950/80 px-2 py-1 text-slate-300"
                >
                  {(row.emocio as string) ?? "?"}{" "}
                  <span className="text-slate-500">({(row.count ?? row.n) as number})</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Sense desglossament.</p>
          )}
        </Card>
      </div>

      <ErrorAlert error={patchError} />

      {list.loading && (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      )}
      <ErrorAlert error={list.error} onRetry={list.refetch} />

      {list.data && !list.loading && (
        <Card title={`Fitxers (${list.data.total})`}>
          {list.data.items.length === 0 ? (
            <EmptyState title="No hi ha imatges" hint="Executa migracions i seed si cal." />
          ) : (
            <>
              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-700 text-xs uppercase text-slate-500">
                      <th className="py-2 pr-3">Codi</th>
                      <th className="py-2 pr-3">Emoció</th>
                      <th className="py-2 pr-3">Tipus</th>
                      <th className="py-2 pr-3">Activa</th>
                      <th className="py-2 pr-3 text-right">Acció</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.data.items.map((img) => (
                      <tr key={img.id} className="border-b border-slate-800/80">
                        <td className="py-2 pr-3 font-medium text-slate-200">{img.codi}</td>
                        <td className="py-2 pr-3 text-slate-400">{img.emocio}</td>
                        <td className="py-2 pr-3 text-slate-500">{img.tipus}</td>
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
                            variant="secondary"
                            type="button"
                            className="text-xs"
                            disabled={busyId === img.id}
                            onClick={() => void toggleActive(img.id, img.activa)}
                          >
                            {busyId === img.id ? "…" : img.activa ? "Desactivar" : "Activar"}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <Button variant="secondary" disabled={skip <= 0} type="button" onClick={() => setSkip((s) => Math.max(0, s - limit))}>
                  Anterior
                </Button>
                <span className="text-xs text-slate-500">
                  {skip + 1}–{Math.min(skip + limit, list.data.total)} de {list.data.total}
                </span>
                <Button
                  variant="secondary"
                  disabled={skip + limit >= list.data.total}
                  type="button"
                  onClick={() => setSkip((s) => s + limit)}
                >
                  Següent
                </Button>
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  );
  */
}
