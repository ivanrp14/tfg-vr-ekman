# Dashboard User Manual — VR Ekman

> **Privacy notice.** All dashboard screenshots in this manual were produced with
> anonymised, synthetically generated demo data (`DEMO001`–`DEMO005`, codes `1xx-xx`).
> No real participant data is shown.
>
> **Stimulus images notice.** Figure 14 shows faces from the study's licensed
> facial-expression stimulus set. Those images are reproduced here only to document
> the catalogue screen and must not be redistributed outside the study.

---

## Table of contents

**Part I — Using the dashboard**

1. [Purpose and roles](#1-purpose-and-roles)
2. [How the system fits together](#2-how-the-system-fits-together)
3. [Requirements and startup](#3-requirements-and-startup)
4. [Security and personal data](#4-security-and-personal-data)
5. [Login](#5-login)
6. [Navigation, filters and language](#6-navigation-filters-and-language)
7. [Overview](#7-overview)
8. [Participants](#8-participants)
9. [New participant](#9-new-participant)
10. [Sessions](#10-sessions)
11. [Session detail](#11-session-detail)
12. [Stimulus images](#12-stimulus-images)
13. [Forms](#13-forms)
14. [Experimental analytics](#14-experimental-analytics)
15. [Form response analysis](#15-form-response-analysis)
16. [Exports](#16-exports)
17. [Settings](#17-settings)

**Part II — Unity integration**

18. [Unity ↔ backend: the complete flow](#18-unity--backend-the-complete-flow)
19. [Endpoint reference for Unity](#19-endpoint-reference-for-unity)
20. [Where Unity data appears in the dashboard](#20-where-unity-data-appears-in-the-dashboard)
21. [Unity client status: what is pending](#21-unity-client-status-what-is-pending)

**Part III — Reference**

22. [Troubleshooting](#22-troubleshooting)
23. [Glossary](#23-glossary)
24. [Technical guide for developers](#24-technical-guide-for-developers)

---

# Part I — Using the dashboard

## 1. Purpose and roles

The **VR Ekman dashboard** is a private web application for running and analysing a
virtual-reality emotion-recognition study. It serves two kinds of users:

| Role | Main tasks |
|---|---|
| **Researcher** | Register participants, review sessions, interpret analytics, export data |
| **Study coordinator** | Configure scenario order, upload stimulus images, manage questionnaires |

A key design rule: **the dashboard almost never writes experimental data**. Unity is the
only client that creates sessions and uploads trial results. The dashboard prepares the
study (participants, images, forms, settings) and then reads, filters, visualises and
exports whatever Unity produced.

---

## 2. How the system fits together

Three pieces cooperate. Understanding this makes every screen easier to interpret.

```mermaid
flowchart LR
  subgraph headset [Meta Quest]
    U["Unity VR client"]
  end
  subgraph server [Server]
    API["FastAPI backend"]
    DB[("PostgreSQL 16")]
    OL["Ollama (AI translation)"]
  end
  subgraph browser [Researcher's browser]
    W["React dashboard"]
  end

  W -- "1. prepare study<br/>(participant code, images, forms, settings)" --> API
  U -- "2. run session<br/>X-Unity-Token" --> API
  API --> DB
  API --> OL
  W -- "3. read results<br/>Bearer JWT" --> API
```

The three numbered steps map directly to how you will use this manual:

1. **Prepare** — you create a participant code and configure the study (chapters 9, 12, 13, 17).
2. **Run** — the participant puts on the headset; Unity talks to the backend (chapters 18–20).
3. **Analyse** — you review what came back (chapters 7, 10, 11, 14, 15, 16).

**Two separate authentication schemes** are used, and this is important:

| Client | Credential | Header |
|---|---|---|
| Dashboard (you) | Username + password → JWT | `Authorization: Bearer <access_token>` |
| Unity | Shared static token | `X-Unity-Token: <UNITY_API_TOKEN>` |

They are not interchangeable. A dashboard JWT cannot upload results, and the Unity
token cannot read the analytics endpoints. The only endpoint that accepts both is the
image file download (`GET /images/{id}/file`), because Unity needs to fetch the stimulus
images and the dashboard needs to preview them.

---

## 3. Requirements and startup

### Local development

```
docker compose up -d
```

| Service | URL | Description |
|---|---|---|
| `db` | `localhost:5432` | PostgreSQL 16 |
| `ollama` | `localhost:11434` | Local LLM used for form translation |
| `api` | `localhost:8000` | FastAPI backend |
| `dashboard` | `localhost:3000` | React + Vite SPA (production build) |

Alembic migrations run automatically before the API starts accepting requests.

For frontend development, `npm run dev` serves the dashboard on `localhost:5173` and
proxies API prefixes to `localhost:8000`.

> **Note for developers.** The Vite dev server proxies `/participants`, `/sessions`,
> `/images`, `/forms`, `/analytics`, `/export`, `/settings`, `/auth`, `/scenario-orders`
> and `/health` to the backend. Because those prefixes overlap with SPA routes, typing
> `http://localhost:5173/participants` directly in the address bar returns raw API JSON
> instead of the app. Always navigate from within the app.

### Environment variables (`.env`)

| Variable | Purpose |
|---|---|
| `DASHBOARD_USER` | Admin username |
| `DASHBOARD_PASSWORD_HASH` | Bcrypt hash of the admin password (`$` escaped as `$$`) |
| `JWT_SECRET_KEY` / `JWT_REFRESH_SECRET_KEY` | Token signing secrets |
| `UNITY_API_TOKEN` | Shared token Unity sends in `X-Unity-Token` |
| `CORS_ORIGINS` | Comma-separated list of allowed dashboard origins |
| `VITE_API_URL` | Backend URL as seen by the browser |
| `EXPORT_MAX_ROWS` | Row cap for exports (default 500 000) |

> **Production.** `CORS_ORIGINS` must list the exact dashboard origin. The wildcard
> `*` is not used any more, and it is incompatible with credentialed requests anyway.

---

## 4. Security and personal data

- Access tokens live in `sessionStorage` and disappear when the tab closes; the refresh
  token is kept in `localStorage` so a reload does not force a new login.
- Participant records contain demographic data (age, gender, country, city, education,
  VR experience). Treat them under your institution's data-protection rules.
- The participant **code** (e.g. `231-22`) is the only identifier that should ever be
  spoken aloud or written on paper. Never share raw UUIDs outside the system.
- CSV and JSON exports contain the full raw dataset. Move them only through approved channels.

---

## 5. Login

![Login page](screenshots/01-login.png)
*Figure 1 — Login page. The badge in the bottom-right corner confirms the browser can reach the API.*

**Steps**

1. Open the dashboard URL.
2. Enter your **username** (default `admin`) and **password**.
3. Click **Sign in**.

On success you land on the Overview and two JWTs are stored. If the credentials are
wrong, an error appears under the button.

The **Configuration** panel is a reminder that `VITE_API_URL` must point at the backend
and that the backend must allow CORS for this origin. If the **API connected** badge is
missing or red, fix that before trying to log in — the problem is connectivity, not the password.

---

## 6. Navigation, filters and language

The sidebar groups screens into three families:

- **DATA** — Overview, Participants, New participant, Sessions, Images, Forms
- **ANALYSIS** — Analytics, Form response analysis
- **TOOLS** — Exports, Settings

### Global filters

Most screens share one filter bar: **start date**, **end date**, **scenario**, **participant**
(code or UUID). The selection is held in a shared React context, so setting a filter on
Overview also applies it on Sessions, Analytics, Form analysis and Exports. **Clear filters**
is disabled when nothing is active.

When a filter is active, the screen states it explicitly:

![Sessions filtered by participant](screenshots/06-sessions-filtered.png)
*Figure 2 — Sessions filtered to a single participant. Note the "Active filters" line under the bar and the result count dropping to 1.*

### Language

The **CA / ES / EN** switch in the header re-renders the interface instantly; nothing
reloads and no data is refetched.

![Dashboard in Spanish](screenshots/33-language-es.png)
*Figure 3 — The same Overview in Spanish.*

![Dashboard in Catalan](screenshots/34-language-ca.png)
*Figure 4 — The same Overview in Catalan.*

The chosen language is remembered in `localStorage`. It affects the **dashboard interface
only** — it does not change which language Unity shows to participants. That is controlled
separately by the form definitions (chapter 13).

---

## 7. Overview

![Overview](screenshots/02-overview.png)
*Figure 5 — Overview: hero panel with total recorded trials, the global filter bar, and four KPI cards.*

### KPI cards

| Card | Meaning | Affected by filters? |
|---|---|---|
| **Participants** | Participants in the database | No — always the global total |
| **Sessions** | Sessions matching the active filters | Yes |
| **Average accuracy** | Share of trials where the chosen emotion matched the stimulus | Yes |
| **Response time** | Weighted median reaction time | Yes |

The **Average accuracy** card also names the best-recognised emotion underneath.

![Overview activity](screenshots/03-overview-activity.png)
*Figure 6 — Recent activity and the "Reading the result" summary.*

- **Recent activity** — the five most recent sessions with scenario, response count,
  timestamp and status pill. Clicking a row opens the session detail.
- **Reading the result** — names the emotion with the highest accuracy (*Best recognition*)
  and the weakest one (*Needs improvement*). A quick sanity check, not a statistical claim.
- **Forms** — how many form responses have been submitted in total, with a shortcut to the
  form analysis screen.

---

## 8. Participants

![Participants](screenshots/05-participants.png)
*Figure 7 — Participant list, 40 rows per page.*

| Column | Description |
|---|---|
| **Code** | The identifier handed to the participant, format `{header}-{n}` |
| **Status** | `Registered` — profile complete. `Pending` — created on the web but not yet filled in by Unity's pre-experiment form |
| **ID** | Internal UUID used by the API |
| **Age** | Age in years, or `–` when still pending |
| **Created** | When the record was created |
| **Action** | **Sessions** — jumps to the Sessions screen pre-filtered to this participant |

> **There is no separate participant detail page.** Everything about a participant is
> reachable either from this table or from the **Participant data** card inside any of
> their sessions (Figure 11).

The `Pending` status is expected and normal: the dashboard creates the code before the
session, and Unity fills in the demographic profile later through the pre-experiment form.

---

## 9. New participant

This is step 1 of every experimental run.

![New participant](screenshots/18-new-participant.png)
*Figure 8 — New participant screen before creating anything.*

**Steps**

1. Click **New participant**.
2. Choose a **VR order**:
   - *Automatic* — the backend applies the current Settings mode (chapter 17).
   - A specific header (`123`, `132`, `213`, `231`, `312`, `321`) — forces that scenario order.
3. Click **Create participant**.

![Participant created](screenshots/19-participant-created.png)
*Figure 9 — After creation: code `231-22`, header `231`, and the resolved scenario order.*

The result panel gives you four things:

| Field | Example | What it is for |
|---|---|---|
| **Code** | `231-22` | **Write this down and give it to the participant.** Unity asks for it. |
| **Header** | `231` | The three digits that encode the scenario order |
| **Participant ID** | `72cd32b1-…` | Internal UUID; you normally never need it |
| **Order** | 1. Tension 2. Relaxed 3. Museum | The order Unity will run the scenarios in |

### How the header encodes the order

Each digit is a scenario:

| Digit | Scenario |
|---|---|
| `1` | Museum |
| `2` | Tension |
| `3` | Relaxed |

So `231` means Tension → Relaxed → Museum, exactly as shown in Figure 9. The `ui`
scenario (the no-VR control condition) always runs first and is not part of the header.

This is the single most important handoff between the dashboard and Unity, and
chapter 18 shows the exact API call Unity makes with this code.

---

## 10. Sessions

![Sessions](screenshots/07-sessions.png)
*Figure 10 — Sessions list, 30 rows per page.*

| Column | Description |
|---|---|
| **Started** | When Unity called `POST /sessions` |
| **Scenario** | Museum, Tension, Relaxed or UI (no VR) |
| **Status** | See below |
| **Responses** | How many trial results Unity has uploaded |
| **Participant** | Participant UUID |
| **Action** | **Detail** — opens the session detail |

### Reading the status

| Pill | Meaning | What to do |
|---|---|---|
| `active` | Session created, Unity may still be running or uploading | Normal during a run. If it stays active with 0 responses long after the session, the run was abandoned. |
| `completada` / `completed` | Unity closed the session normally | Nothing |
| `interrupted` | The participant or researcher stopped the run | Decide whether to exclude it from analysis |
| `error` | Unity reported a failure | Investigate before including the data |

> **Why two "completed" values?** Older rows were written with the Catalan value
> `completada` before the database was renamed to English. Both are accepted and both
> display as a completed session; the API always returns `completed`.

A session with status `active` and **0 responses** is the normal state between
`POST /sessions` and `POST /sessions/{id}/results` — Unity uploads all trials in a single
batch at the end, not one by one.

---

## 11. Session detail

This screen is where you inspect exactly what Unity sent for one run.

![Session detail](screenshots/08-session-detail.png)
*Figure 11 — Session metadata and the shared participant profile.*

**Metadata** — session UUID, participant UUID, scenario, status, start and end time, and
the number of stimuli presented. *Ended: In progress* means Unity never sent the closing
status call.

**Participant data** — the demographic profile. It is shared by all sessions of the same
participant, so it is shown here for convenience rather than being session-specific.

### Form responses

If Unity submitted a questionnaire for this session, it is rendered in full:

![Session form answers](screenshots/11-session-form-answers.png)
*Figure 12 — Form summary: which form, when it was submitted, how many fields were answered, and the total time.*

![Session form rows](screenshots/12-session-form-rows.png)
*Figure 13 — Every question with the participant's answer and the time they spent on it.*

The **Time to answer** column is the per-question time Unity measured
(`response_time_ms`). Hidden fields such as `Session Id` and `Scenario Id` are filled in
automatically by Unity and show `0 ms`.

> **This is not the VR reaction time.** Form timing measures how long someone took to
> answer a questionnaire item. The VR reaction time (how fast they identified an emotion
> on an image) is a different field and appears in the trials table below.

If nothing was submitted, an explicit empty state is shown:

![No form submitted](screenshots/09-session-forms.png)
*Figure 14 — Empty state. The backend also checks the participant's other sessions before concluding that no form exists.*

### Per-trial results

![Face tracking per trial](screenshots/10-session-facetracking.png)
*Figure 15 — Trial-by-trial correctness and reaction time. The "Sample JSON" control reveals the raw face-tracking payload.*

Each row is one image presentation: its order in the sequence, whether the chosen emotion
matched the stimulus, and the reaction time in milliseconds.

**The `Correct` column is computed by the database, not by Unity.** Unity only reports
which emotion the participant chose; a PostgreSQL trigger compares it with the image's
ground-truth emotion. This guarantees the dataset stays consistent even if the client
changes.

---

## 12. Stimulus images

![Images](screenshots/13-images.png)
*Figure 16 — Upload form and catalogue statistics.*

### Uploading

1. **Choose File** — a JPEG or PNG.
2. **Code** — a unique short identifier, e.g. `M03-JOY-APEX`.
3. **Emotion** — the ground truth used to score every response to this image.
4. **Kind** — e.g. `real` or `synthetic`.
5. **Identity** — optional actor identifier, e.g. `actor_07`, so you can control for face identity.
6. **Active for upcoming trials** — whether new sessions may use it.
7. **Upload**.

The **Statistics** panel shows totals and a per-emotion breakdown. Balancing these counts
matters: if one emotion has far fewer images, its accuracy figure in the analytics will
rest on a much smaller sample.

![Images list](screenshots/14-images-list.png)
*Figure 17 — The catalogue. Each row shows the preview, code, tags, stored filename and the active toggle.*

> **Deactivating is not deleting.** It only stops the image from being picked for *new*
> sessions. Sessions already created keep their stored `image_order`, so historical data
> stays reproducible.

**The Emotion field is the ground truth for the whole study.** Mislabelling an image
silently corrupts the accuracy and confusion-matrix figures for every session that uses it.

---

## 13. Forms

Forms are the questionnaires **Unity** shows to participants. You author them here;
Unity downloads them at runtime.

![Forms](screenshots/15-forms.png)
*Figure 18 — Form list on the left, editor on the right.*

### The three canonical forms

| Form | Moment | When Unity shows it |
|---|---|---|
| `pre_experiment_v1` | `before_experiment` | Once, before the first scenario |
| `post_scenario_presence_v1` | `after_scenario` | After **each** scenario |
| `final_experiment_v1` | `after_experiment` | Once, after all scenarios |

Each exists in Catalan, Spanish and English. In the list, every version shows an **active**
badge per language — Unity only ever receives active versions.

### Editing fields

![Form fields](screenshots/16-forms-fields.png)
*Figure 19 — Fields are numbered, reorderable, and each has a question, a type and a required flag.*

| Type | What Unity renders | Value sent back |
|---|---|---|
| Short text | Single-line input | string |
| Long text | Multi-line input | string |
| Number | Numeric input, honouring `config.min`/`max` | number |
| Single choice | One button per option | the option's `value` |
| Yes / No | Boolean choice | `true` / `false` |
| Scale 1-7 | Seven buttons with anchor labels at both ends | integer 1–7 |
| Hidden (automatic) | Nothing — filled by the system | e.g. `session_id`, `scenario_id` |
| Two numbers, Word list, Numeric scale | Legacy types kept for compatibility | varies |

The **Options** section (collapsed by default) holds the choices for single-choice fields.
Internal field keys are generated automatically from the question text, so you write
questions in natural language and never touch the keys.

A field can also be made conditional through `config.visible_if`, so Unity only shows it
when another answer has a given value — for example, only asking for a description of a
technical problem when the participant said there was one.

### Saving and translating

![Save and translate](screenshots/17-forms-translate.png)
*Figure 20 — The editor's action bar.*

- **Save** — stores this language version.
- **Save and translate AI** — saves, then calls the local Ollama model to generate the
  missing language versions in one step.
- **Clear** — discards the draft.

> **Always review AI translations before activating them.** Quality depends on the local
> model, and a mistranslated Likert anchor changes what participants are actually answering.
> If Ollama is not running, this button returns an error and plain **Save** still works.

The **CA / ES / EN** tabs above the list select which language version you are editing.
This is separate from the interface language switch in the header.

---

## 14. Experimental analytics

![Analytics](screenshots/20-analytics-top.png)
*Figure 21 — Analytics with the filter bar and the five section tabs.*

Everything on this screen respects the global filters. The five tabs are
**Performance**, **Timing and tracking**, **Participants**, **Context** and **Form analysis**.

### 14.1 Performance — accuracy and errors

![Accuracy and confusion matrix](screenshots/21-analytics-accuracy-confusion.png)
*Figure 22 — Accuracy by emotion, and the confusion matrix over 690 trials.*

**Accuracy by emotion** — the hit rate for each ground-truth emotion.

**Confusion matrix** — rows are the true emotion, columns are what the participant chose.
The green diagonal is correct answers; everything off-diagonal is an error, and the
position tells you *which* mistake was made. Reading across a row answers "when the image
really was sadness, what did people say instead?". **Show percentages** switches from raw
counts to row-normalised percentages, which is what you want when emotions have unequal
sample sizes.

**Accuracy per emotion** repeats the same information as a sorted bar list, which makes
the weakest emotion obvious at a glance.

![Valence distribution](screenshots/22-analytics-valence.png)
*Figure 23 — Valence distribution and the scenario comparison cards.*

**Valence distribution** groups the seven emotions into three buckets — positive (joy,
surprise), neutral, negative (sadness, fear, disgust, anger) — and compares what was
*shown* with what was *answered*.

![Valence detail](screenshots/23-analytics-scenario.png)
*Figure 24 — The bias figures under the valence chart, and the ANOVA panel.*

The three cards show **bias**: response proportion minus stimulus proportion. A value near
`0.0 %` means the participant's answers matched the emotional composition of the stimuli.
A positive negative-bias would mean they over-reported negative emotions relative to what
was actually shown.

**Scenario comparison** shows accuracy, mean reaction time and session count per scenario,
and runs a one-way ANOVA when there is enough data. In Figure 24 it reports *"Not enough
data for this metric"* — that is the expected, honest behaviour on a small demo dataset,
not a bug.

Two further sections in this tab handle repeated images:

- **Images repeated across scenarios** — the same image shown in different VR environments.
  A high consistency rate means the environment did not change the participant's judgement.
- **Test-retest reliability (within scenario)** — an image shown twice inside the same
  session. Requires the *Repeated images* setting to be greater than zero (chapter 17);
  otherwise it correctly reports that there are no repeat pairs.

### 14.2 Timing and tracking

![Timing tab](screenshots/25-analytics-timing.png)
*Figure 25 — Learning curve and reaction-time distribution.*

**Learning and fatigue** plots accuracy and reaction time against trial position. The
banner above the chart quantifies the change between the first and second half of the
session — in Figure 25, a 13.8 % drop, which is the kind of fatigue effect this chart
exists to surface.

**VR reaction time** shows the median (p50) and 90th percentile (p90) per emotion. The p90
matters because reaction times are skewed: a few very slow trials can move the mean while
leaving the median untouched.

![Hesitation and face tracking](screenshots/24-analytics-learning.png)
*Figure 26 — Hesitation rate and the face-tracking comparison.*

**Hesitation** flags trials slower than `max(2000 ms, p75 of the cohort)`. It separates
*being right* from *being confident*: the panel in Figure 26 reports that hesitating on
disgust reduced correctness by 80.4 %. **Detail by emotion** expands to per-emotion rates
with separate accuracy figures for hesitant and confident trials.

**Face tracking** compares the mean facial action-unit magnitude on correct versus
incorrect trials, when Unity captured that data.

### 14.3 Participants

![Participant segmentation](screenshots/26-analytics-segments.png)
*Figure 27 — Segmentation by prior VR experience and by age band.*

Splits results by prior VR experience (grouping *some / comfortable / lots / expert* as
"With experience") and by age band. The charts require at least five participants per
group and otherwise display *"Not enough data for this metric"* while still listing the
underlying reaction times.

### 14.4 Context

![VR vs literature](screenshots/27-analytics-literature.png)
*Figure 28 — Comparison against published benchmarks.*

Places the study's overall accuracy next to the classic Ekman & Friesen (1971) range.
The warning line is deliberate: published studies used static photographs on a screen,
not stimuli embedded in a VR environment, so this is **context, not a like-for-like
comparison**.

### Interpreting the metrics

| Metric | Measures | Caveat |
|---|---|---|
| Accuracy | Chosen emotion equals ground truth | Binary; a near-miss counts the same as a wild guess |
| Reaction time | Milliseconds from image shown to emotion chosen | As measured by Unity |
| Hesitation rate | Trials above `max(2000 ms, p75)` | Threshold is a convention, not a standard |
| Consistency rate | Same answer for the same image across scenarios | Needs multi-scenario data per participant |
| Bias | Response proportion − stimulus proportion | Only meaningful with a balanced image catalogue |

---

## 15. Form response analysis

![Form analysis](screenshots/28-form-analysis.png)
*Figure 29 — Questionnaire analytics across all filtered sessions.*

While the session detail shows one participant's answers, this screen aggregates them.

| Card | Meaning |
|---|---|
| **Forms** | Distinct form versions found in the filtered sessions |
| **Questions** | Total question fields across those forms |
| **Sessions** | Sessions that submitted at least one form |
| **Participants** | Distinct participants behind those sessions |
| **Values** | Distinct answer values collected |

**Quick read** highlights the form with the largest sample, the question with the highest
median answer time, and the single slowest recorded answer. A consistently slow question
usually means it is confusingly worded.

![Form analysis detail](screenshots/29-form-analysis-detail.png)
*Figure 30 — One question expanded to show its answer distribution.*

Expanding a question lists each distinct answer with how many sessions and participants
chose it and the median time to answer. The header note is a deliberate caveat: the timing
column is a **median with no outlier filtering**, so a single participant who walked away
mid-question will show up.

---

## 16. Exports

![Exports](screenshots/30-exports.png)
*Figure 31 — Download centre, with the active filter summary.*

![Export files](screenshots/31-exports-files.png)
*Figure 32 — The four filtered CSVs and the full JSON export.*

### Filtered CSVs

These respect the filter bar exactly, so you can export a single cohort.

| File | One row per | Key columns |
|---|---|---|
| `responses.csv` | Trial | participant code, session, scenario, image, ground truth, response, correctness, reaction time, repeat flag |
| `sessions.csv` | Session | participant code, scenario, status, start, end, response count |
| `forms.csv` | Form answer | session, participant, field key, value, `response_time_ms` |
| `face-tracking.csv` | Trial with tracking data | session, trial order, action-unit values |

For most statistical work, `responses.csv` joined to `sessions.csv` on the session ID is
all you need.

### Full dataset

**Download export-full.json** ignores every filter and returns participants, sessions,
responses, form responses and image metadata in one structured file. Use it for backups
and final deliveries. It can be large and is capped by `EXPORT_MAX_ROWS`.

---

## 17. Settings

![Settings](screenshots/32-settings.png)
*Figure 33 — Scenario order mode and per-scenario repeat counts.*

### Scenario order

| Mode | Behaviour |
|---|---|
| **Random** | Each new participant gets a random header |
| **Balanced (least used)** | The backend picks the header with the fewest participants so far |
| **Fixed** | Every new participant gets the same header |

**Balanced** is the sensible default for a counterbalanced design: it keeps the six
possible orders evenly represented so that scenario order does not confound the results.
The mode applies to participants created *after* you save.

### Repeated images per scenario

Sets how many images appear **twice** within the same session, enabling the test-retest
analysis. The first appearance is stored with `is_repeat = false`, the second with `true`,
and the second is deliberately placed non-adjacent to the first.

Setting this to `0` — as in Figure 33 — disables within-session test-retest, which is why
that analytics section reports no repeat pairs. Each repeat adds one trial to the session,
so raising it lengthens the run.

The UI scenario does not support repetitions.

---

# Part II — Unity integration

## 18. Unity ↔ backend: the complete flow

This chapter answers "how does the web react with Unity". The short version: they never
talk to each other directly. **They share a database through the backend API.** The
dashboard writes the setup, Unity writes the measurements, and the dashboard reads them back.

### The full sequence

```mermaid
sequenceDiagram
    participant R as Researcher (dashboard)
    participant A as Backend API
    participant U as Unity (Quest)

    R->>A: POST /participants/web
    A-->>R: code 231-22, order [tension, relaxed, museum]
    Note over R,U: The code is given to the participant verbally or on paper

    U->>A: GET /scenario-orders/by-code/231-22
    A-->>U: participant_id + order

    U->>A: GET /forms/by-moment/before_experiment?lang=ca
    A-->>U: pre-experiment form definition
    Note over U: Participant fills in the demographic form

    loop For each scenario in order
        U->>A: POST /sessions {participant_id, scenario}
        A-->>U: session_id + ordered image list
        Note over U: Presents each image, records emotion + reaction time
        U->>A: POST /sessions/{id}/results (all trials in one batch)
        U->>A: GET /forms/by-moment/after_scenario?lang=ca
        U->>A: POST /sessions/{id}/form-response
        U->>A: PATCH /sessions/{id}/status {completed}
    end

    U->>A: GET /forms/by-moment/after_experiment?lang=ca
    U->>A: POST /sessions/{id}/form-response

    R->>A: GET /analytics/* , GET /sessions
    A-->>R: Aggregated results shown in the dashboard
```

### Step 1 — The researcher creates the code

Done in the dashboard (chapter 9). This is the only participant-creation path in normal
use: the dashboard assigns the code and the counterbalanced scenario order.

### Step 2 — Unity resolves the code

The participant types the code they were given. Unity exchanges it for the internal UUID
and the scenario order. **This is the join point between the two halves of the system.**

Using the participant created in Figure 9, the real request and response are:

```http
GET /scenario-orders/by-code/231-22
X-Unity-Token: <UNITY_API_TOKEN>
```

```json
{
  "participant_id": "72cd32b1-97e5-43d3-9c7c-2f378a784694",
  "code": "231-22",
  "header": "231",
  "order": ["tension", "relaxed", "museum"],
  "mapping": { "1": "museum", "2": "tension", "3": "relaxed" }
}
```

The `order` array matches the **Order** chips shown in Figure 9 exactly. Unity must run
the scenarios in that sequence. An unknown code returns `404`.

> Unity must **not** call `GET /participants/by-code/{code}`. That endpoint exists but is
> protected by the dashboard JWT and will reject the Unity token.

### Step 3 — Unity fetches the right form

Forms are requested by *moment*, not by name, so you can add or change questionnaires from
the dashboard without shipping a new Unity build:

```http
GET /forms/by-moment/before_experiment?lang=ca
X-Unity-Token: <UNITY_API_TOKEN>
```

The response is an **array** of active form definitions; Unity renders each in order using
the field types described in chapter 13.

### Step 4 — Unity creates a session

```http
POST /sessions
X-Unity-Token: <UNITY_API_TOKEN>
Content-Type: application/json

{ "participant_id": "72cd32b1-97e5-43d3-9c7c-2f378a784694", "scenario": "tension" }
```

The backend replies with the session ID and the **exact image sequence**:

```json
{
  "session_id": "b10da782-9494-4fef-af1b-332112a60b0f",
  "images": [
    { "image_id": "6f23a2b0-…", "emotion": "joy", "url": "http://…/images/6f23a2b0-…/file", "is_repeat": false }
  ]
}
```

**The server decides the order, not Unity.** The shuffle and the placement of repeated
images happen in the backend so the sequence is stored and reproducible. Unity must keep
this array and present the images in exactly this order.

The moment this call succeeds, the run appears in the dashboard's Sessions list with
status `active` and 0 responses.

### Step 5 — Unity uploads the results

All trials go up in one batch after the scenario finishes:

```json
{
  "responses": [
    {
      "image_id": "6f23a2b0-…",
      "trial_order": 1,
      "response_emotion": "joy",
      "reaction_time_ms": 1320,
      "hand_trajectory": [],
      "face_tracking": { "AU12": 0.61, "AU4": 0.08 }
    }
  ]
}
```

The backend enforces strict consistency, and each rule maps to a specific error code:

| Rule | Error if violated |
|---|---|
| The session must exist | `SESSION_NOT_FOUND` (404) |
| The session must still be `active` | `SESSION_NOT_ACTIVE` (409) |
| Response count must equal the image count | `RESULT_COUNT_MISMATCH` (400) |
| `trial_order` must be 1..n with no gaps | `INVALID_ORDER_SEQUENCE` (400) |
| No duplicate `trial_order` | `DUPLICATE_ORDER` (400) |
| Each `image_id` must match its position | `IMAGE_ORDER_MISMATCH` (400) |
| `response_emotion` must be a valid emotion | `INVALID_EMOTION` (400) |

Note the consequence of `SESSION_NOT_ACTIVE`: **close the session only after the results
upload succeeds.** If Unity closes first, the results can no longer be attached.

Unity never sends a correctness flag. The database computes it by comparing the response
with the image's ground-truth emotion.

### Step 6 — Unity submits the questionnaire

```http
POST /sessions/{session_id}/form-response
```

```json
{
  "responses": {
    "_form": { "name": "post_scenario_presence_v1", "version": "1", "lang": "ca" },
    "answers": [
      { "field": "scenario_id", "type": "hidden", "value": "museum", "response_time_ms": 0 },
      { "field": "presence_involvement", "type": "likert_1_7", "value": 6,
        "label": "To what extent did you feel involved…", "response_time_ms": 1840 }
    ]
  }
}
```

The `_form` block identifies which definition and language was used; the dashboard relies
on it to group answers in the form analysis. `response_time_ms` is measured from the
moment a question becomes interactable until the participant confirms — it is **not** the
VR image reaction time.

### Step 7 — Unity closes the session

```http
PATCH /sessions/{session_id}/status
{ "status": "completed" }
```

Accepted values are `completed`, `error` and `interrupted`. Distinguishing a genuine
technical failure from a participant who chose to stop is what lets you clean the dataset
later, so it is worth getting right.

---

## 19. Endpoint reference for Unity

Every endpoint below requires the `X-Unity-Token` header.

| # | Method & path | Purpose |
|---|---|---|
| 1 | `GET /scenario-orders/by-code/{code}` | Resolve a participant code to UUID + scenario order |
| 2 | `GET /scenario-orders/header` | Ask the backend for the next header (only if Unity creates participants) |
| 3 | `GET /forms/by-moment/{moment}?lang=` | Active forms for `before_experiment`, `after_scenario`, `after_experiment` |
| 4 | `GET /forms/by-name/{name}?lang=` | One specific form (legacy, kept for compatibility) |
| 5 | `POST /participants` | Create a participant directly (not used in the dashboard-first flow) |
| 6 | `POST /sessions` | Create a session, receive the ordered image list |
| 7 | `GET /images/{id}/file` | Download a stimulus image |
| 8 | `POST /sessions/{id}/results` | Upload all trial results in one batch |
| 9 | `POST /sessions/{id}/form-response` | Submit questionnaire answers |
| 10 | `PATCH /sessions/{id}/status` | Close the session |

Everything else — participant lists, analytics, exports, settings, form authoring — is
dashboard-only and requires a JWT.

### Error format

All failures share one envelope:

```json
{ "error": { "code": "SESSION_NOT_ACTIVE", "message": "…", "details": null } }
```

Unity should branch on `code`, never on the human-readable `message`.

### Implementation recommendations

- Keep the `session_id` and the returned image array for the whole scenario; never reorder locally.
- Upload results only once the scenario is complete, then close the session.
- Handle network retries without double-uploading: a retry after a successful upload will
  fail with `SESSION_NOT_ACTIVE`, which should be treated as "already done", not as an error.
- Auto-fill `hidden` fields (`session_id`, `scenario_id`) from the runtime.
- Measure `response_time_ms` with an unscaled clock such as `Time.realtimeSinceStartup`.
- Never let **Continue** skip a visible required field.

---

## 20. Where Unity data appears in the dashboard

This table is the practical answer to "how does the web react to Unity": each call Unity
makes changes something you can see.

| Unity action | Immediate effect in the dashboard | Screen / figure |
|---|---|---|
| Resolves a participant code | Nothing visible — a read-only lookup | — |
| `POST /sessions` | A new row appears with status `active`, 0 responses | Sessions (Fig. 10) |
| Presents images | Nothing yet — trials are buffered in the headset | — |
| `POST /.../results` | Response count jumps to the trial count; accuracy, confusion matrix, reaction times and learning curve all update | Sessions, Analytics (Fig. 22, 25, 26) |
| `POST /.../form-response` | The session's form card fills in; questionnaire analytics update | Session detail (Fig. 12, 13), Form analysis (Fig. 29) |
| `PATCH /.../status` | Status pill changes to `completed`, and *Ended* gets a timestamp | Sessions, Session detail (Fig. 11) |
| Sends `face_tracking` | Face-tracking comparison and per-trial JSON become available | Analytics (Fig. 26), Session detail (Fig. 15) |
| Pre-experiment form answered | Participant status flips `Pending` → `Registered` | Participants (Fig. 7) |

The dashboard has **no live push**: it fetches data when you open or refresh a screen.
During a running session, reload the page to see the latest state.

### Reading a session's progress

| What you see | What it means |
|---|---|
| `active`, 0 responses | Session created; participant is in the middle of the run |
| `active`, N responses | Results uploaded but the closing status call never arrived |
| `completed`, N responses | Normal, complete run |
| `completed`, 0 responses | Session was closed before results were uploaded — data lost |
| `error` / `interrupted` | Decide explicitly whether to keep it in the analysis |

---

## 21. Unity client status: what is pending

**Implemented and verified:** the entire backend contract. Every endpoint in chapter 19
exists, is authenticated, validated, and was exercised against a live database while
writing this manual (the `231-22` example in chapter 18 is a real request/response pair).

**Not in this repository:** the Unity C# client itself. The following are therefore
outside the scope of this manual and remain to be built:

- Scene composition for the museum, tension and relaxed environments
- The in-VR emotion selection interface and its input handling
- Hand-trajectory and face-tracking capture using the device SDK
- C# serialisation layer and HTTP client with retry handling
- Local state machine driving the scenario sequence
- The runtime form renderer for the field types in chapter 13

When that client is written, this chapter should be replaced with its architecture and a
record of which parts of the contract were validated end to end on-device.

---

# Part III — Reference

## 22. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| "API connected" badge missing | Backend down or `VITE_API_URL` wrong | `docker compose ps`, then check the variable |
| Login fails with invalid credentials | Wrong hash in `.env` | Regenerate: `docker exec tfg-vr-ekman-api python -c "import bcrypt; print(bcrypt.hashpw(b'yourpass', bcrypt.gensalt()).decode())"`, escape `$` as `$$` |
| Unity gets 401 on every call | `UNITY_API_TOKEN` mismatch | Compare the headset build's token with `.env`, then restart the API |
| Unity gets `SESSION_NOT_ACTIVE` | Session closed before results were uploaded | Upload results first, then `PATCH /status` |
| Unity gets `RESULT_COUNT_MISMATCH` | Trials dropped or the image list was re-shuffled locally | Send exactly the array returned by `POST /sessions` |
| Analytics empty | No sessions with responses match the filters | Clear filters; check sessions have a non-zero response count |
| Participant stuck on `Pending` | Pre-experiment form never submitted | Confirm Unity posts the `before_experiment` form |
| Test-retest section empty | Repeated images set to 0 | Raise it in Settings; only affects new sessions |
| ANOVA says "not enough data" | Too few sessions per scenario | Expected on small samples, not an error |
| AI translation fails | Ollama not running or model not pulled | `docker compose up -d ollama` then `docker exec tfg-vr-ekman-ollama ollama pull qwen2.5:1.5b` |
| Export times out | Dataset above `EXPORT_MAX_ROWS` | Raise the limit or use filtered CSVs |

---

## 23. Glossary

| Term | Definition |
|---|---|
| **Scenario** | VR environment: Museum, Tension, Relaxed, or UI (no-VR control) |
| **Trial** | One image presentation plus the participant's emotion choice |
| **Ground-truth emotion** | The emotion label assigned to a stimulus image by the researcher |
| **Response emotion** | The emotion the participant selected in VR |
| **Reaction time** | Milliseconds from image shown to emotion chosen |
| **Hesitation** | A trial slower than `max(2000 ms, p75 of the cohort)` |
| **Header** | Three digits encoding the scenario order, e.g. `231` = Tension → Relaxed → Museum |
| **Code** | The participant identifier, `{header}-{n}`, e.g. `231-22` |
| **Moment** | When Unity shows a form: `before_experiment`, `after_scenario`, `after_experiment` |
| **Active form** | The form version Unity receives for a given moment and language |
| **Valence** | Positive (joy, surprise), neutral, or negative (sadness, fear, disgust, anger) |
| **`is_repeat`** | Marks the second appearance of an image within one session |
| **Bias** | Response proportion minus stimulus proportion, per valence bucket |

---

## 24. Technical guide for developers

### 24.1 Repository structure

```
tfg-vr-ekman/
├── backend/                  # FastAPI application
│   ├── app/
│   │   ├── api/routes/       # HTTP handlers, one file per resource
│   │   ├── core/             # Config, security, exceptions, rate limiting
│   │   ├── models/           # SQLAlchemy ORM models
│   │   ├── repositories/     # Database access
│   │   ├── schemas/          # Pydantic request/response models
│   │   ├── services/         # Business logic
│   │   ├── analytics/        # Aggregation SQL
│   │   ├── utils/            # Emotion validation, scenario slugs, status mapping
│   │   └── scripts/          # Seed scripts
│   ├── alembic/              # Migrations
│   └── tests/
├── dashboard/                # React + TypeScript + Vite
│   ├── public/locales/       # ca / es / en translation files
│   └── src/
│       ├── api/client.ts     # Typed API client
│       ├── components/       # UI and chart components
│       ├── hooks/            # useAsyncResource, FilterContext
│       ├── pages/            # One file per route
│       ├── types/api.ts      # Interfaces mirroring backend schemas
│       └── utils/
├── assets/images/            # Stimulus images
├── docs/                     # This documentation
└── docker-compose.yml
```

### 24.2 Data model

```
Participant 1──* Session 1──* Response *──1 Image
                    │
                    └──1 FormResponse   (answers_json JSONB)
```

- **Session** stores `image_order` (UUID array) and `repeat_order`, which is what makes a
  run reproducible.
- **Response** holds `response_emotion`, `is_correct`, `reaction_time_ms`, plus optional
  `hand_trajectory_json` and `face_tracking_json`.
- **FormResponse** keeps answers in a JSONB column so form schemas can evolve without migrations.

### 24.3 Layer responsibilities

| Layer | Does | Must not |
|---|---|---|
| `api/routes/` | Parse request, call service, return response | Contain business logic |
| `services/` | Business rules, validation, orchestration | Query the database directly |
| `repositories/` | All database access | Contain business rules |
| `schemas/` | Pydantic contracts | Reference ORM models |
| `models/` | Table definitions | Contain logic |

### 24.4 Running things

```bash
# Backend tests
docker exec tfg-vr-ekman-api pytest --tb=short -q

# Dashboard type-check and production build
cd dashboard && npm run build

# Migrations
docker exec tfg-vr-ekman-api alembic upgrade head

# Seed demo participants, sessions and results
docker exec tfg-vr-ekman-api python -m app.scripts.seed_demo_data

# Seed the three canonical forms in three languages
docker exec tfg-vr-ekman-api python -m app.scripts.seed_forms
```

### 24.5 Extension points

- **New analytics chart** — add a repository query, a service function, a route in
  `api/routes/analytics.py`, a typed call in `client.ts`, an interface in `types/api.ts`,
  and a component rendered from `AnalyticsPage.tsx`.
- **New form field type** — extend `FormFieldType` in `types/api.ts`, add it to the editor
  dropdown in `FormsPage.tsx`, render it in `FormResponseAnswersView.tsx`, and implement
  it in the Unity renderer.
- **New export** — add a route in `api/routes/export.py`, a download helper in `client.ts`,
  and a card in `ExportsPage.tsx`.

### 24.6 Deliberate design decisions

| Decision | Reason |
|---|---|
| `answers_json` stays JSONB | Form schemas vary by version; a fixed model would block dashboard-authored forms |
| `face_tracking_json` / `hand_trajectory_json` stay flexible | Lets the Unity tracking payload evolve without a migration |
| `is_correct` computed by a database trigger | Keeps scoring authoritative and independent of the client |
| Image order generated server-side | Makes the stimulus sequence reproducible and auditable |
| Analytics group keys are stable identifiers | The frontend translates them; the backend never emits display text |
| Both `completada` and `completed` accepted | Historical rows predate the English rename; the API always returns `completed` |

---

*VR Ekman — TFG, UPC. Backend: FastAPI + PostgreSQL. Frontend: React + TypeScript + Vite.
Dashboard screenshots captured from a local instance with synthetic demo data.*
