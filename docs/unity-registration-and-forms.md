# Unity registration and dynamic forms

This document lists the Unity-side changes required by the new registration flow.

## 1. Scenario header

Before generating the visible participant code, Unity must request:

```http
GET /scenario-orders/header
X-Unity-Token: <UNITY_API_TOKEN>
```

Example response:

```json
{
  "header": "123",
  "order": ["museum", "tension", "relaxed"],
  "mapping": {
    "1": "museum",
    "2": "tension",
    "3": "relaxed"
  }
}
```

The backend chooses the least-used valid header by reading existing participant codes. If there is a tie, it picks the lexicographically first header. This endpoint does not reserve an id.

## 2. Participant code format

Unity keeps generating the random part locally, but must prefix it with the returned header:

```text
{header}-{random}
```

Example:

```text
123-erifnd-dfdfdf
```

The first three digits define the VR scenario order:

- `1` means `museum`
- `2` means `tension`
- `3` means `relaxed`

So:

- `123` means `museum`, then `tension`, then `relaxed`
- `132` means `museum`, then `relaxed`, then `tension`
- `321` means `relaxed`, then `tension`, then `museum`

The `ui` scenario is not part of this header.

## 3. Creating the participant and sessions

Unity still creates the participant with:

```http
POST /participants
X-Unity-Token: <UNITY_API_TOKEN>
Content-Type: application/json
```

Example body:

```json
{
  "codi": "123-erifnd-dfdfdf",
  "genere": "na",
  "origen": "unity",
  "exp_vr": "web_pending",
  "exp_vr_hores": 0
}
```

After this, Unity must create sessions according to the decoded order. For header `123`, create/run the VR sessions in this order:

1. `POST /sessions` with `"scenario": "museum"`
2. `POST /sessions` with `"scenario": "tension"`
3. `POST /sessions` with `"scenario": "relaxed"`

## 4. Getting a form by name

Unity can request the active form definition by name:

```http
GET /forms/by-name/pre_registration
X-Unity-Token: <UNITY_API_TOKEN>
```

Example response:

```json
{
  "definition_id": "00000000-0000-0000-0000-000000000000",
  "name": "pre_registration",
  "title": "Formulario previo",
  "version": "1",
  "fields": [
    {
      "field": "estado_inicial",
      "label": "Estado inicial",
      "type": "word_list",
      "ordre": 1,
      "required": true,
      "options": [
        { "label": "Calmado", "value": "calmado", "ordre": 1 },
        { "label": "Nervioso", "value": "nervioso", "ordre": 2 }
      ]
    },
    {
      "field": "comentario",
      "label": "Comentario",
      "type": "text",
      "ordre": 2,
      "required": false,
      "options": []
    },
    {
      "field": "rango",
      "label": "Rango",
      "type": "number_pair",
      "ordre": 3,
      "required": true,
      "options": [
        { "label": "Numero 1", "value": "number_1", "ordre": 1 },
        { "label": "Numero 2", "value": "number_2", "ordre": 2 }
      ]
    }
  ]
}
```

Field rendering rules:

- `word_list`: render a selectable list using `options`; send one selected `value`.
- `text`: render a text input; send a string.
- `number_pair`: render two numeric inputs using the two option `value` keys; send an object with those two numeric values.

## 5. Sending form answers

Unity keeps using the existing questionnaire endpoint:

```http
POST /sessions/{session_id}/questionnaire
X-Unity-Token: <UNITY_API_TOKEN>
Content-Type: application/json
```

Recommended body:

```json
{
  "responses": {
    "_form": {
      "definition_id": "00000000-0000-0000-0000-000000000000",
      "name": "pre_registration",
      "title": "Formulario previo",
      "version": "1"
    },
    "answers": [
      {
        "field": "estado_inicial",
        "type": "word_list",
        "value": "calmado",
        "label": "Estado inicial",
        "ordre": 1
      },
      {
        "field": "comentario",
        "type": "text",
        "value": "Sin incidencias",
        "label": "Comentario",
        "ordre": 2
      },
      {
        "field": "rango",
        "type": "number_pair",
        "value": { "number_1": 2, "number_2": 7 },
        "label": "Rango",
        "ordre": 3
      }
    ]
  }
}
```

When `_form` is present, the backend preserves it and does not inject `_questionnaire` metadata.

## 6. Unity implementation checklist

- Add a call to `GET /scenario-orders/header` before creating the visible participant code.
- Generate `codi` as `{header}-{random}` and keep using it in `POST /participants`.
- Decode the header locally to decide the VR scenario order.
- Add a form-definition client for `GET /forms/by-name/{name}`.
- Render `word_list`, `text`, and `number_pair` fields from the returned schema.
- Send form answers through `POST /sessions/{session_id}/questionnaire` using `_form` metadata.
- Keep the returned `session_id` and image order unchanged for the usual trial/result flow.
