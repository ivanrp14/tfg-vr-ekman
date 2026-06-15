import json
from typing import Any

import httpx
from pydantic import BaseModel, Field, ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.exceptions import AppError
from app.repositories import form_definition_repository
from app.schemas.form import (
    FormDefinitionCreate,
    FormDefinitionTranslateIn,
    FormDefinitionTranslateOut,
    FormDefinitionUpdate,
    FormFieldIn,
    FormOptionIn,
)
from app.services import form_service


LANGUAGE_NAMES = {
    "ca": "Catalan",
    "es": "Spanish from Spain",
    "en": "English",
}
TRANSLATABLE_CONFIG_KEYS = {"min_label", "max_label"}


class _TranslatedOption(BaseModel):
    value: str
    label: str


class _TranslatedField(BaseModel):
    field: str
    label: str
    options: list[_TranslatedOption] = Field(default_factory=list)
    config: dict[str, Any] | None = None


class _TranslatedContent(BaseModel):
    title: str
    description: str | None = None
    fields: list[_TranslatedField]


class _TranslationMap(BaseModel):
    translations: dict[str, str] = Field(default_factory=dict)


def _clean_lang(value: str) -> str:
    return value.strip().lower()


def _clean_text(value: object, fallback: str, max_length: int) -> str:
    text = value.strip() if isinstance(value, str) else ""
    if not text:
        text = fallback
    return text[:max_length]


def _clean_optional_text(value: object, fallback: str | None, max_length: int) -> str | None:
    if fallback is None:
        return None
    text = value.strip() if isinstance(value, str) else ""
    if not text:
        text = fallback
    return text[:max_length]


def _translatable_config(config: dict[str, Any] | None) -> dict[str, str]:
    if not config:
        return {}
    return {
        key: value
        for key, value in config.items()
        if key in TRANSLATABLE_CONFIG_KEYS and isinstance(value, str)
    }


def _source_text_items(source: FormDefinitionCreate) -> dict[str, str]:
    items: dict[str, str] = {"title": source.title}
    if source.description:
        items["description"] = source.description

    for field in source.fields:
        field_prefix = f"fields.{field.field}"
        items[f"{field_prefix}.label"] = field.label
        for option in field.options:
            items[f"{field_prefix}.options.{option.value}.label"] = option.label
        for key, value in _translatable_config(field.config).items():
            if value.strip():
                items[f"{field_prefix}.config.{key}"] = value
    return items


def _translation_prompt(
    *,
    source_lang: str,
    target_lang: str,
    source: FormDefinitionCreate,
) -> list[dict[str, str]]:
    document = {
        "source_language": LANGUAGE_NAMES[source_lang],
        "target_language": LANGUAGE_NAMES[target_lang],
        "texts": _source_text_items(source),
    }
    return [
        {
            "role": "system",
            "content": (
                "You are a professional translator for questionnaires used in a VR "
                "emotion-recognition study. Return valid JSON only. Translate every "
                "value in the input texts object from the source language to the target "
                "language. Preserve the keys exactly. Do not translate identifiers, do "
                "not add keys, do not remove keys, and do not include explanations. "
                'Return exactly this JSON shape: {"translations": {"same.key": "translated text"}}'
            ),
        },
        {
            "role": "user",
            "content": json.dumps(document, ensure_ascii=False),
        },
    ]


def _json_from_model_content(content: str) -> dict[str, Any]:
    text = content.strip()
    if text.startswith("```"):
        lines = text.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].startswith("```"):
            lines = lines[:-1]
        text = "\n".join(lines).strip()

    try:
        value = json.loads(text)
    except json.JSONDecodeError:
        start = text.find("{")
        end = text.rfind("}")
        if start < 0 or end < start:
            raise
        value = json.loads(text[start : end + 1])

    if not isinstance(value, dict):
        raise ValueError("Translation response must be a JSON object")
    return value


def _translated_content_from_map(
    source: FormDefinitionCreate,
    translated: _TranslationMap,
) -> _TranslatedContent:
    translations = translated.translations

    fields: list[_TranslatedField] = []
    for source_field in source.fields:
        field_prefix = f"fields.{source_field.field}"
        fields.append(
            _TranslatedField(
                field=source_field.field,
                label=translations.get(f"{field_prefix}.label", source_field.label),
                options=[
                    _TranslatedOption(
                        value=option.value,
                        label=translations.get(
                            f"{field_prefix}.options.{option.value}.label",
                            option.label,
                        ),
                    )
                    for option in source_field.options
                ],
                config={
                    key: translations.get(f"{field_prefix}.config.{key}", value)
                    for key, value in _translatable_config(source_field.config).items()
                },
            )
        )

    return _TranslatedContent(
        title=translations.get("title", source.title),
        description=(
            translations.get("description", source.description)
            if source.description is not None
            else None
        ),
        fields=fields,
    )


def _validate_translated_shape(
    source: FormDefinitionCreate,
    translated: _TranslatedContent,
) -> None:
    translated_fields = {field.field: field for field in translated.fields}
    missing_fields = [
        field.field for field in source.fields if field.field not in translated_fields
    ]
    if missing_fields:
        raise ValueError(f"Missing translated fields: {', '.join(missing_fields)}")

    for source_field in source.fields:
        translated_field = translated_fields[source_field.field]
        translated_options = {option.value: option for option in translated_field.options}
        missing_options = [
            option.value
            for option in source_field.options
            if option.value not in translated_options
        ]
        if missing_options:
            raise ValueError(
                f"Missing translated options for {source_field.field}: "
                f"{', '.join(missing_options)}"
            )


async def _ask_ollama(
    *,
    source_lang: str,
    target_lang: str,
    source: FormDefinitionCreate,
) -> _TranslatedContent:
    settings = get_settings()
    url = settings.ollama_base_url.rstrip("/")
    body = {
        "model": settings.ollama_model,
        "stream": False,
        "format": "json",
        "messages": _translation_prompt(
            source_lang=source_lang,
            target_lang=target_lang,
            source=source,
        ),
        "options": {"temperature": 0},
    }

    try:
        async with httpx.AsyncClient(timeout=settings.ollama_timeout_seconds) as client:
            response = await client.post(f"{url}/api/chat", json=body)
    except httpx.RequestError as exc:
        raise AppError(
            "OLLAMA_UNAVAILABLE",
            "Ollama is not reachable. Start the Ollama container and pull the configured model.",
            status_code=503,
            details={"base_url": url, "model": settings.ollama_model, "reason": str(exc)},
        ) from exc

    if response.status_code >= 400:
        raise AppError(
            "OLLAMA_TRANSLATION_FAILED",
            "Ollama could not translate the form. Check that the configured model is installed.",
            status_code=502,
            details={
                "base_url": url,
                "model": settings.ollama_model,
                "status_code": response.status_code,
                "response": response.text[:500],
            },
        )

    try:
        payload = response.json()
        content = payload["message"]["content"]
        model_content = _json_from_model_content(content)
        if "translations" in model_content:
            translated = _translated_content_from_map(
                source,
                _TranslationMap.model_validate(model_content),
            )
        else:
            translated = _TranslatedContent.model_validate(model_content)
        _validate_translated_shape(source, translated)
        return translated
    except (KeyError, TypeError, ValueError, ValidationError, json.JSONDecodeError) as exc:
        raise AppError(
            "OLLAMA_TRANSLATION_INVALID",
            "Ollama returned a response that does not match the form structure.",
            status_code=502,
            details={"model": settings.ollama_model, "reason": str(exc)},
        ) from exc


def _merge_config(
    source_config: dict[str, Any] | None,
    translated_config: dict[str, Any] | None,
) -> dict[str, Any] | None:
    if source_config is None:
        return None
    merged = dict(source_config)
    translated_config = translated_config or {}
    for key in TRANSLATABLE_CONFIG_KEYS:
        source_value = source_config.get(key)
        translated_value = translated_config.get(key)
        if isinstance(source_value, str) and source_value.strip() and isinstance(translated_value, str):
            merged[key] = translated_value.strip()
    return merged


def _payload_from_translation(
    *,
    source: FormDefinitionCreate,
    target_lang: str,
    translated: _TranslatedContent,
) -> FormDefinitionCreate:
    translated_fields = {field.field: field for field in translated.fields}

    fields: list[FormFieldIn] = []
    for source_field in source.fields:
        translated_field = translated_fields[source_field.field]
        translated_options = {option.value: option for option in translated_field.options}
        fields.append(
            FormFieldIn(
                field=source_field.field,
                label=_clean_text(translated_field.label, source_field.label, 500),
                type=source_field.type,
                order=source_field.order,
                required=source_field.required,
                options=[
                    FormOptionIn(
                        label=_clean_text(
                            translated_options[option.value].label,
                            option.label,
                            100,
                        ),
                        value=option.value,
                        order=option.order,
                    )
                    for option in source_field.options
                ],
                config=_merge_config(source_field.config, translated_field.config),
            )
        )

    return FormDefinitionCreate(
        name=source.name,
        title=_clean_text(translated.title, source.title, 255),
        version=source.version,
        lang=target_lang,
        description=_clean_optional_text(translated.description, source.description, 2000),
        moment=source.moment,
        is_active=source.is_active,
        fields=fields,
    )


def _target_langs(body: FormDefinitionTranslateIn) -> list[str]:
    source_lang = _clean_lang(body.source.lang)
    if source_lang not in LANGUAGE_NAMES:
        raise AppError(
            "FORM_TRANSLATION_SOURCE_LANG_UNSUPPORTED",
            "Source language must be one of: ca, es, en",
            status_code=400,
            details={"source_lang": source_lang},
        )

    targets = body.target_langs or list(LANGUAGE_NAMES.keys())
    clean_targets = [_clean_lang(lang) for lang in targets]
    unsupported = [lang for lang in clean_targets if lang not in LANGUAGE_NAMES]
    if unsupported:
        raise AppError(
            "FORM_TRANSLATION_TARGET_LANG_UNSUPPORTED",
            "Target languages must be one of: ca, es, en",
            status_code=400,
            details={"target_langs": unsupported},
        )

    result = [lang for lang in clean_targets if lang != source_lang]
    if not result:
        raise AppError(
            "FORM_TRANSLATION_NO_TARGETS",
            "At least one target language different from the source language is required",
            status_code=400,
        )
    return result


async def _upsert_translation(
    db: AsyncSession,
    payload: FormDefinitionCreate,
    *,
    overwrite_existing: bool,
):
    existing = await form_definition_repository.get_by_identity(
        db,
        name=payload.name,
        version=payload.version,
        lang=payload.lang,
    )
    if existing is None:
        return await form_service.create_form_definition(db, payload)
    if not overwrite_existing:
        raise AppError(
            "FORM_TRANSLATION_EXISTS",
            "A translated form already exists for this name, version and language",
            status_code=409,
            details={"name": payload.name, "version": payload.version, "lang": payload.lang},
        )
    update_payload = FormDefinitionUpdate.model_validate(payload.model_dump())
    return await form_service.update_form_definition(db, existing.id, update_payload)


async def translate_and_save_form_definition(
    db: AsyncSession,
    body: FormDefinitionTranslateIn,
) -> FormDefinitionTranslateOut:
    targets = _target_langs(body)
    source_lang = _clean_lang(body.source.lang)
    settings = get_settings()
    saved_items = []

    for target_lang in targets:
        translated = await _ask_ollama(
            source_lang=source_lang,
            target_lang=target_lang,
            source=body.source,
        )
        payload = _payload_from_translation(
            source=body.source,
            target_lang=target_lang,
            translated=translated,
        )
        saved_items.append(
            await _upsert_translation(
                db,
                payload,
                overwrite_existing=body.overwrite_existing,
            )
        )

    return FormDefinitionTranslateOut(
        source_lang=source_lang,
        target_langs=targets,
        model=settings.ollama_model,
        items=saved_items,
    )
