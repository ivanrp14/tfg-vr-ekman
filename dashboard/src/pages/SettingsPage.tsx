import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ApiError, settingsApi, type ScenarioOrderMode, type ScenarioOrderSettings, type ScenarioSettingsItem } from "../api/client";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { SelectField, TextInput } from "../components/ui/Field";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";

const VR_SCENARIOS = ["museum", "tension", "relaxed"] as const;

export default function SettingsPage() {
  const { t } = useTranslation();

  // Scenario order
  const [orderSettings, setOrderSettings] = useState<ScenarioOrderSettings | null>(null);
  const [orderLoading, setOrderLoading] = useState(true);
  const [orderSaving, setOrderSaving] = useState(false);
  const [orderError, setOrderError] = useState<ApiError | Error | null>(null);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderMode, setOrderMode] = useState<ScenarioOrderMode>("balanced");
  const [fixedHeader, setFixedHeader] = useState("");

  // Scenario repeat settings
  const [, setRepeatSettings] = useState<ScenarioSettingsItem[]>([]);
  const [repeatLoading, setRepeatLoading] = useState(true);
  const [repeatError, setRepeatError] = useState<ApiError | Error | null>(null);
  const [repeatSaving, setRepeatSaving] = useState<string | null>(null);
  const [repeatSuccess, setRepeatSuccess] = useState<string | null>(null);
  const [repeatValues, setRepeatValues] = useState<Record<string, number>>({});

  useEffect(() => {
    setOrderLoading(true);
    settingsApi
      .getScenarioOrder()
      .then((data) => {
        setOrderSettings(data);
        setOrderMode(data.scenario_order_mode);
        setFixedHeader(data.scenario_order_fixed_header ?? "");
      })
      .catch((e) => setOrderError(e instanceof Error ? e : new Error(String(e))))
      .finally(() => setOrderLoading(false));

    setRepeatLoading(true);
    settingsApi
      .listScenarioSettings()
      .then((data) => {
        setRepeatSettings(data);
        setRepeatValues(Object.fromEntries(data.map((s) => [s.scenario, s.max_repeated_images])));
      })
      .catch((e) => setRepeatError(e instanceof Error ? e : new Error(String(e))))
      .finally(() => setRepeatLoading(false));
  }, []);

  async function saveOrderSettings() {
    setOrderSaving(true);
    setOrderError(null);
    setOrderSuccess(false);
    try {
      const data = await settingsApi.putScenarioOrder({
        scenario_order_mode: orderMode,
        scenario_order_fixed_header: orderMode === "fixed" ? fixedHeader || null : null,
      });
      setOrderSettings(data);
      setOrderSuccess(true);
      setTimeout(() => setOrderSuccess(false), 3000);
    } catch (e) {
      setOrderError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setOrderSaving(false);
    }
  }

  async function saveRepeatSetting(scenario: string) {
    setRepeatSaving(scenario);
    setRepeatError(null);
    setRepeatSuccess(null);
    try {
      const updated = await settingsApi.putScenarioSetting(scenario, repeatValues[scenario] ?? 0);
      setRepeatSettings((prev) => prev.map((s) => (s.scenario === scenario ? updated : s)));
      setRepeatSuccess(scenario);
      setTimeout(() => setRepeatSuccess(null), 3000);
    } catch (e) {
      setRepeatError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setRepeatSaving(null);
    }
  }

  const scenarioDisplayName: Record<string, string> = {
    museum: t("scenario.museum"),
    tension: t("scenario.tension"),
    relaxed: t("scenario.relaxed"),
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Admin"
        title={t("settings.title")}
        description={t("settings.description")}
      />

      {/* Scenario order section */}
      <Card title={t("settings.scenarioOrder")}>
        {orderLoading && (
          <div className="flex justify-center py-4">
            <Spinner className="h-6 w-6" />
          </div>
        )}
        <ErrorAlert error={orderError} />
        {!orderLoading && (
          <div className="space-y-4">
            <SelectField
              label={t("settings.orderMode")}
              onChange={(e) => setOrderMode(e.target.value as ScenarioOrderMode)}
              value={orderMode}
            >
              <option value="balanced">{t("settings.orderModeBalanced")}</option>
              <option value="random">{t("settings.orderModeRandom")}</option>
              <option value="fixed">{t("settings.orderModeFixed")}</option>
            </SelectField>

            {orderMode === "fixed" && (
              <div className="space-y-1">
                <TextInput
                  label={t("settings.fixedHeader")}
                  maxLength={3}
                  onChange={(e) => setFixedHeader(e.target.value.replace(/[^123]/g, ""))}
                  placeholder="e.g. 231"
                  value={fixedHeader}
                />
                <p className="text-xs text-ink-muted">{t("settings.fixedHeaderHint")}</p>
                {orderSettings && (
                  <p className="text-xs text-ink-muted">
                    {t("settings.validHeaders")}:{" "}
                    <span className="font-mono">{orderSettings.valid_headers.join(", ")}</span>
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center gap-3">
              <Button
                disabled={orderSaving}
                onClick={() => void saveOrderSettings()}
                type="button"
              >
                {orderSaving ? t("settings.saving") : t("settings.save")}
              </Button>
              {orderSuccess && (
                <span className="text-sm font-medium text-emerald-700">{t("settings.saved")}</span>
              )}
            </div>
          </div>
        )}
      </Card>

      {/* Per-scenario repeat settings */}
      <Card title={t("settings.repeatImages")}>
        <p className="mb-4 text-sm text-ink-muted">{t("settings.repeatHint")}</p>
        {repeatLoading && (
          <div className="flex justify-center py-4">
            <Spinner className="h-6 w-6" />
          </div>
        )}
        <ErrorAlert error={repeatError} />
        {!repeatLoading && (
          <div className="space-y-4">
            {VR_SCENARIOS.map((scenario) => {
              const label = scenarioDisplayName[scenario] ?? scenario;
              const val = repeatValues[scenario] ?? 0;
              const isSaving = repeatSaving === scenario;
              const isSuccess = repeatSuccess === scenario;
              return (
                <div key={scenario} className="flex items-end gap-3">
                  <div className="flex-1">
                    <TextInput
                      label={`${t("settings.scenario")}: ${label}`}
                      min={0}
                      onChange={(e) =>
                        setRepeatValues((prev) => ({
                          ...prev,
                          [scenario]: Math.max(0, parseInt(e.target.value, 10) || 0),
                        }))
                      }
                      type="number"
                      value={String(val)}
                    />
                  </div>
                  <Button
                    disabled={isSaving}
                    onClick={() => void saveRepeatSetting(scenario)}
                    size="sm"
                    type="button"
                    variant="secondary"
                  >
                    {isSaving ? t("settings.saving") : t("settings.save")}
                  </Button>
                  {isSuccess && (
                    <span className="text-sm text-emerald-700">{t("settings.saved")}</span>
                  )}
                </div>
              );
            })}

            <div className="rounded-xl border border-line bg-surface-subtle px-4 py-3 text-sm text-ink-muted">
              <span className="font-semibold">UI</span> — {t("settings.uiDisabled")}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
