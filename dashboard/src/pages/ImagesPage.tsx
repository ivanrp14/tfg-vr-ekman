import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { ApiError, imagesApi } from "../api/client";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import {
  fieldClassName,
  FieldLabel,
  SelectField,
  TextInput,
} from "../components/ui/Field";
import { ImageThumb } from "../components/ui/ImageThumb";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { useAsyncResource } from "../hooks/useAsyncResource";
import { emotionOrder, formatEmotionLabel } from "../utils/emotions";

const emotionValues = ["alegria", "tristesa", "por", "enfado", "sorpresa", "fastig", "neutral"] as const;
type EmotionValue = (typeof emotionValues)[number];

const tagClassName =
  "inline-flex items-center rounded-full border border-line bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-ink-soft";

type UploadFormState = {
  codi: string;
  emocio: EmotionValue;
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
  useTranslation(); // triggers re-render on language change for emotion labels
  const emotionOptions = emotionOrder.map((v) => ({ value: v, label: formatEmotionLabel(v) }));
  const [skip, setSkip] = useState(0);
  const [uploadForm, setUploadForm] = useState<UploadFormState>(() =>
    makeEmptyUploadForm(),
  );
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
      codi:
        current.codi || !selected
          ? current.codi
          : deriveCodeFromFilename(selected.name),
    }));
  }

  async function onUpload(event: FormEvent) {
    event.preventDefault();
    setUploadError(null);
    setUploadSuccess(null);

    if (!uploadForm.file) {
      setUploadError(
        new ApiError(
          0,
          "IMAGE_FILE_REQUIRED",
          "Selecciona una imatge abans de pujar-la.",
        ),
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
      setUploadError(
        e instanceof ApiError ? e : new ApiError(0, "UPLOAD_ERROR", String(e)),
      );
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
      setPatchError(
        e instanceof ApiError ? e : new ApiError(0, "PATCH_ERROR", String(e)),
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Catàleg"
        title="Imatges d'estímul"
        description="Puja imatges i etiqueta-les amb emoció, tipus i identitat abans d'usar-les a Unity."
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr),360px]">
        <Card title="Nova imatge">
          <form
            className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr),260px]"
            onSubmit={onUpload}
          >
            <div className="space-y-4">
              <label className="block">
                <FieldLabel>Fitxer</FieldLabel>
                <input
                  accept="image/*"
                  className={`${fieldClassName} cursor-pointer file:mr-3 file:rounded-lg file:border-0 file:bg-ink-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-surface hover:file:bg-ink`}
                  key={fileInputKey}
                  onChange={onFileChange}
                  type="file"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput
                  label="Codi"
                  maxLength={50}
                  onChange={(e) =>
                    setUploadForm((current) => ({
                      ...current,
                      codi: e.target.value,
                    }))
                  }
                  required
                  value={uploadForm.codi}
                />
                <SelectField
                  label="Emoció"
                  onChange={(e) =>
                    setUploadForm((current) => ({
                      ...current,
                      emocio: e.target.value as EmotionValue,
                    }))
                  }
                  value={uploadForm.emocio}
                >
                  {emotionOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </SelectField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput
                  label="Tipus"
                  maxLength={20}
                  onChange={(e) =>
                    setUploadForm((current) => ({
                      ...current,
                      tipus: e.target.value,
                    }))
                  }
                  required
                  value={uploadForm.tipus}
                />
                <TextInput
                  label="Identitat"
                  maxLength={50}
                  onChange={(e) =>
                    setUploadForm((current) => ({
                      ...current,
                      identitat: e.target.value,
                    }))
                  }
                  placeholder="p. ex. actor_07"
                  value={uploadForm.identitat}
                />
              </div>

              <label className="flex items-center gap-3 rounded-xl border border-line bg-surface-subtle px-3 py-2.5 text-sm text-ink-soft">
                <input
                  checked={uploadForm.activa}
                  className="h-4 w-4 rounded border-line-strong text-ink-soft focus:ring-ink/20"
                  onChange={(e) =>
                    setUploadForm((current) => ({
                      ...current,
                      activa: e.target.checked,
                    }))
                  }
                  type="checkbox"
                />
                Activa per a les proves següents
              </label>
            </div>

            <div className="rounded-xl border border-dashed border-line-strong bg-surface-subtle p-3">
              <div className="flex h-64 items-center justify-center overflow-hidden rounded-lg border border-line bg-surface">
                {previewUrl ? (
                  <img
                    alt={uploadForm.codi || uploadForm.file?.name || "Vista prèvia"}
                    className="h-full w-full object-contain"
                    src={previewUrl}
                  />
                ) : (
                  <span className="px-4 text-center text-sm text-ink-muted">
                    Selecciona una imatge per veure'n la vista prèvia.
                  </span>
                )}
              </div>
              <p className="mt-3 truncate text-xs text-ink-muted">
                {uploadForm.file ? uploadForm.file.name : "Cap fitxer seleccionat."}
              </p>
            </div>

            <div className="space-y-3 lg:col-span-2">
              <ErrorAlert error={uploadError} />
              {uploadSuccess && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-900/70 px-4 py-3 text-sm text-emerald-100">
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
                  <dt className="text-ink-muted">Total</dt>
                  <dd className="font-semibold text-ink">{stats.data.total}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Actives</dt>
                  <dd className="font-medium text-emerald-700">
                    {stats.data.active}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Inactives</dt>
                  <dd className="text-ink-muted">{stats.data.inactive}</dd>
                </div>
              </dl>
              {(stats.data.by_emotion?.length ?? 0) > 0 && (
                <div className="flex flex-wrap gap-2">
                  {stats.data.by_emotion.map((row, i) => (
                    <span className={tagClassName} key={i}>
                      {formatEmotionLabel(
                        ((row.emocio ?? (row as { emotion?: string }).emotion) as string) ?? "?",
                      )}{" "}
                      ({(row.count ?? row.n) as number})
                    </span>
                  ))}
                </div>
              )}
            </div>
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
            <EmptyState
              title="No hi ha imatges"
              hint="Puja la primera des d'aquest mateix panell."
            />
          ) : (
            <>
              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                      <th className="py-2 pr-3 font-semibold">Vista</th>
                      <th className="py-2 pr-3 font-semibold">Codi</th>
                      <th className="py-2 pr-3 font-semibold">Etiquetes</th>
                      <th className="py-2 pr-3 font-semibold">Fitxer</th>
                      <th className="py-2 pr-3 font-semibold">Activa</th>
                      <th className="py-2 pr-3 text-right font-semibold">Acció</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {list.data.items.map((img) => (
                      <tr key={img.id} className="align-top">
                        <td className="py-2 pr-3">
                          <ImageThumb alt={img.codi} imageId={img.id} />
                        </td>
                        <td className="py-2 pr-3 font-medium text-ink">
                          {img.codi}
                        </td>
                        <td className="py-2 pr-3">
                          <div className="flex flex-wrap gap-2">
                            <span className={tagClassName}>{formatEmotionLabel(img.emocio)}</span>
                            <span className={tagClassName}>{img.tipus}</span>
                            <span className={tagClassName}>
                              {img.identitat ? img.identitat : "sense identitat"}
                            </span>
                          </div>
                        </td>
                        <td className="max-w-[18rem] truncate py-2 pr-3 font-mono text-xs text-ink-muted">
                          {img.ruta_fitxer}
                        </td>
                        <td className="py-2 pr-3">
                          <span
                            className={
                              img.activa
                                ? "font-medium text-emerald-700"
                                : "text-ink-muted line-through"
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
                            size="sm"
                            type="button"
                            variant="secondary"
                          >
                            {busyId === img.id
                              ? "..."
                              : img.activa
                                ? "Desactivar"
                                : "Activar"}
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
                <span className="text-xs text-ink-muted">
                  <span className="font-mono text-ink">
                    {skip + 1}–{Math.min(skip + limit, list.data.total)}
                  </span>{" "}
                  de {list.data.total}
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
      )}
    </div>
  );
}
