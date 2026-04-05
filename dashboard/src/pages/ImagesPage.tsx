import { useState } from "react";
import { ApiError, imagesApi } from "../api/client";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { Button } from "../components/ui/Button";
import { useAsyncResource } from "../hooks/useAsyncResource";

export default function ImagesPage() {
  const [skip, setSkip] = useState(0);
  const limit = 40;
  const listPath = `?skip=${skip}&limit=${limit}`;

  const stats = useAsyncResource("images-stats", () => imagesApi.stats());
  const list = useAsyncResource(`images:${listPath}`, () => imagesApi.list(listPath));

  const [busyId, setBusyId] = useState<string | null>(null);
  const [patchError, setPatchError] = useState<ApiError | null>(null);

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
}
