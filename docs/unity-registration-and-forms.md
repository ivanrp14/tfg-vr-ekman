# Unity registration and dynamic forms

This document lists the Unity-side integration for the participant registration flow.

## 1. Participant code format

Participant codes are now created by the **dashboard admin** (not by Unity).

Format: `{header}-{n}` where:

- `header` is a 3-digit permutation that encodes the VR scenario order.
- `n` is a global sequential number starting at `0`.

Examples: `213-0`, `132-1`, `123-2`.

The digit-to-scenario mapping is:

| Digit | Scenario |
| --- | --- |
| `1` | `museum` |
| `2` | `tension` |
| `3` | `relaxed` |

So `213` means `tension`, then `museum`, then `relaxed`. The `ui` scenario is always first and is not part of the header.

## 2. Unity flow — user types their ID

The new flow in Unity is:

1. Show a text input and ask the participant to type the code the researcher gave them.
2. Call `GET /scenario-orders/by-code/{codi}` to validate the code and retrieve the participant UUID and scenario order.
3. Use the returned `participant_id` when creating sessions.
4. Run scenarios in the order given by `order`.

Unity **no longer creates participants** and **no longer calls `GET /scenario-orders/header`**.

### Step 2: resolve the code

```http
GET /scenario-orders/by-code/213-0
X-Unity-Token: <UNITY_API_TOKEN>
```

Example response:

```json
{
  "participant_id": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "codi": "213-0",
  "header": "213",
  "order": ["tension", "museum", "relaxed"],
  "mapping": {
    "1": "museum",
    "2": "tension",
    "3": "relaxed"
  }
}
```

If the code does not exist the endpoint returns `404`.

### Step 3 & 4: create sessions in order

Use the `participant_id` UUID from step 2. For `order = ["tension", "museum", "relaxed"]`:

1. `POST /sessions` with `"participant_id": "<uuid>", "scenario": "tension"`
2. `POST /sessions` with `"participant_id": "<uuid>", "scenario": "museum"`
3. `POST /sessions` with `"participant_id": "<uuid>", "scenario": "relaxed"`

## 4. Getting forms by moment and language

There are now three canonical, versioned forms. Each one exists in three
languages (`ca`, `es`, `en`) and all are active. Unity should normally fetch
forms by moment, so new forms can be added from the dashboard without changing
Unity code:

| Form name | Moment | When to show it |
| --- | --- | --- |
| `pre_experiment_v1` | `before_experiment` | Before the first VR session. |
| `post_scenario_presence_v1` | `after_scenario` | After each scenario (`ui`, `museum`, `relaxed`, `tension`). |
| `final_experiment_v1` | `after_experiment` | After all scenarios are finished. |

Request the active form definitions for the current moment, passing the desired
language with the optional `lang` query parameter:

```http
GET /forms/by-moment/before_experiment?lang=en
X-Unity-Token: <UNITY_API_TOKEN>
```

The response is an array. Unity should render and submit each returned form in
order. The older `GET /forms/by-name/{name}?lang=en` endpoint remains available
for compatibility.

Example response (truncated):

```json
[
  {
    "definition_id": "00000000-0000-0000-0000-000000000000",
    "name": "pre_experiment_v1",
    "title": "Pre-experiment form",
    "version": "1",
    "lang": "en",
    "description": "Demographic data and prior experience of the participant.",
    "moment": "before_experiment",
    "fields": [
      {
        "field": "age",
        "label": "Age",
        "type": "number",
        "ordre": 2,
        "required": true,
        "options": [],
        "config": { "min": 18, "max": 99 }
      },
      {
        "field": "gender",
        "label": "Gender",
        "type": "select",
        "ordre": 3,
        "required": true,
        "options": [
          { "label": "Female", "value": "dona", "ordre": 1 },
          { "label": "Male", "value": "home", "ordre": 2 }
        ],
        "config": null
      },
      {
        "field": "videogame_experience",
        "label": "Indicate your level of experience and knowledge of video games.",
        "type": "likert_1_7",
        "ordre": 7,
        "required": true,
        "options": [],
        "config": { "min": 1, "max": 7, "min_label": "No experience", "max_label": "Expert" }
      }
    ]
  }
]
```

### Field types and rendering rules

- `text`: single-line text input; send a string.
- `textarea`: multi-line free text; send a string.
- `number`: numeric input. If `config.min` / `config.max` are present, validate the value against them. Send a number.
- `select`: render a single-choice list using `options`; send the chosen option `value`. Do not advance without a value when `required=true`.
- `boolean`: yes/no choice (no `options`); send `true` / `false`. Do not advance without a value when `required=true`.
- `likert_1_7`: integer scale from 1 to 7. Always render seven buttons, `1` through `7`; never fall back to a 1-5 scale. `config.min` / `config.max` may be present as `1` / `7`; otherwise use `1` / `7` as the fallback. `config.min_label` / `config.max_label` are the endpoint anchor labels and should be aligned with the left edge of button `1` and the right edge of button `7`. Send an integer 1-7.
- `hidden`: not shown to the user; fill it automatically from the system (e.g. `session_id`, `scenario_id`).
- `number_pair`, `word_list`, `numeric_scale`: legacy types kept for backward compatibility.

### Conditional visibility

A field may include `config.visible_if` to show it only when another field has a
given value. Example, from `post_scenario_presence_v1`:

```json
{
  "field": "technical_issues_text",
  "type": "textarea",
  "required": false,
  "config": { "visible_if": { "field": "technical_issues", "equals": true } }
}
```

Only show `technical_issues_text` when the `technical_issues` boolean is `true`.

## 5. Sending form answers

Unity sends dynamic form answers through the form-response endpoint:

```http
POST /sessions/{session_id}/form-response
X-Unity-Token: <UNITY_API_TOKEN>
Content-Type: application/json
```

Recommended body:

```json
{
  "responses": {
    "_form": {
      "definition_id": "00000000-0000-0000-0000-000000000000",
      "name": "post_scenario_presence_v1",
      "title": "Post-scenario form",
      "version": "1",
      "lang": "en"
    },
    "answers": [
      {
        "field": "scenario_id",
        "type": "hidden",
        "value": "museum",
        "label": "Scenario completed",
        "ordre": 2,
        "response_time_ms": 0
      },
      {
        "field": "presence_involvement",
        "type": "likert_1_7",
        "value": 6,
        "label": "To what extent did you feel involved...",
        "ordre": 3,
        "response_time_ms": 1840
      },
      {
        "field": "technical_issues",
        "type": "boolean",
        "value": false,
        "label": "Did you have any technical issues...",
        "ordre": 15,
        "response_time_ms": 720
      },
      {
        "field": "scenario_comments",
        "type": "textarea",
        "value": "All good.",
        "label": "Comments about this scenario",
        "ordre": 17,
        "response_time_ms": 4100
      }
    ]
  }
}
```

When `_form` is present, the backend preserves it and does not inject `_questionnaire` metadata.

Each visible answer should include `response_time_ms`: milliseconds from the
moment the question becomes visible/interactable until the participant confirms
or selects an answer. Use an unscaled clock such as `Time.realtimeSinceStartup`.
Do not mix this with `temps_reaccio_ms`, which is still only for VR image trials.
Hidden fields may omit `response_time_ms` or send `0`.

> For analytics, keep `participant_id`, `session_id`, `scenario`, the form `name`,
> the `moment`, the `answers`, `response_time_ms`, and `created_at`.

## 6. Unity implementation checklist

- Show a text input for the participant to enter their code (given by the researcher).
- Call `GET /scenario-orders/by-code/{codi}` to validate the code and get `participant_id` + `order`.
- Create sessions in the order returned by `order`, using the `participant_id` UUID.
- Add a form-definition client for `GET /forms/by-moment/{moment}?lang={lang}`.
- Fetch `before_experiment` before the run, `after_scenario` after each scenario, and `after_experiment` at the end; render every form returned by each request.
- Render `text`, `textarea`, `number`, `select`, `boolean`, `likert_1_7` and `hidden` fields from the returned schema (see field rules above).
- Honor `config.min`/`config.max` for `number` and `likert_1_7`, `config.min_label`/`config.max_label` for `likert_1_7`, and `config.visible_if` for conditional fields.
- Center option button groups horizontally. Use a correctly sliced button sprite (`Image Type = Sliced`, border set on all four sides) so the outline does not deform when scaled.
- Do not let `Continue` skip visible required fields. For `select`, `boolean`, and `likert_1_7`, either advance on selection or keep `Continue` disabled until a value is selected. For `text`, `textarea`, and `number`, show `Continue` and validate before advancing.
- Auto-fill `hidden` fields (`session_id`, `scenario_id`) from the system.
- Measure `response_time_ms` for each visible form question.
- Send form answers through `POST /sessions/{session_id}/form-response` using `_form` metadata.
- Keep the returned `session_id` and image order unchanged for the usual trial/result flow.
