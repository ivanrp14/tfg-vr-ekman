"""Seed the canonical TFG forms (pre / post-scenario / final) in ca, es and en.

This wipes ALL existing form definitions and recreates the three forms below,
one active definition per language.

Run inside the API container:

    docker compose exec api python -m app.scripts.seed_forms
"""

import asyncio
from typing import Any

from sqlalchemy import delete

from app.core.database import AsyncSessionLocal
from app.models.form_definition import FormDefinition, FormField, FormOption

LANGS = ("ca", "es", "en")


def t(ca: str, es: str, en: str) -> dict[str, str]:
    return {"ca": ca, "es": es, "en": en}


def _is_translation(value: Any) -> bool:
    return isinstance(value, dict) and set(value.keys()) == {"ca", "es", "en"}


def _resolve(value: Any, lang: str) -> Any:
    if _is_translation(value):
        return value[lang]
    if isinstance(value, dict):
        return {key: _resolve(item, lang) for key, item in value.items()}
    if isinstance(value, list):
        return [_resolve(item, lang) for item in value]
    return value


# --- Reusable Likert anchor labels -------------------------------------------

ANCHOR_NONE_EXTREME = {
    "min": 1,
    "max": 7,
    "min_label": t("Gens", "Nada", "Not at all"),
    "max_label": t("Moltíssim", "Muchísimo", "Extremely"),
}
ANCHOR_EXPERIENCE = {
    "min": 1,
    "max": 7,
    "min_label": t("Cap experiència", "Ninguna experiencia", "No experience"),
    "max_label": t("Expert/a", "Experto/a", "Expert"),
}
ANCHOR_FREQUENCY = {
    "min": 1,
    "max": 7,
    "min_label": t("Mai", "Nunca", "Never"),
    "max_label": t("Cada dia", "Cada día", "Every day"),
}
ANCHOR_DISCOMFORT_FREQ = {
    "min": 1,
    "max": 7,
    "min_label": t("Mai", "Nunca", "Never"),
    "max_label": t("Molt sovint", "Muy a menudo", "Very often"),
}
ANCHOR_DIFFICULTY = {
    "min": 1,
    "max": 7,
    "min_label": t("Gens difícil", "Nada difícil", "Not difficult at all"),
    "max_label": t("Molt difícil", "Muy difícil", "Very difficult"),
}

SCENARIO_OPTIONS = [
    {"value": "ui", "label": t("Interfície", "Interfaz", "Interface")},
    {"value": "museu", "label": t("Museu", "Museo", "Museum")},
    {"value": "relaxat", "label": t("Relaxat", "Relajado", "Relaxed")},
    {"value": "tensio", "label": t("Tensió", "Tensión", "Tension")},
    {"value": "cap", "label": t("Cap en concret", "Ninguno en concreto", "None in particular")},
]


# --- Form definitions ---------------------------------------------------------

PRE_EXPERIMENT = {
    "name": "pre_experiment_v1",
    "moment": "before_experiment",
    "title": t("Formulari previ", "Formulario previo", "Pre-experiment form"),
    "description": t(
        "Dades demogràfiques i experiència prèvia del participant.",
        "Datos demográficos y experiencia previa del participante.",
        "Demographic data and prior experience of the participant.",
    ),
    "fields": [
        {
            "field": "participant_code",
            "type": "text",
            "required": True,
            "label": t("Codi del participant", "Código del participante", "Participant code"),
        },
        {
            "field": "age",
            "type": "number",
            "required": True,
            "config": {"min": 18, "max": 99},
            "label": t("Edat", "Edad", "Age"),
        },
        {
            "field": "gender",
            "type": "select",
            "required": True,
            "label": t("Gènere", "Género", "Gender"),
            "options": [
                {"value": "dona", "label": t("Dona", "Mujer", "Female")},
                {"value": "home", "label": t("Home", "Hombre", "Male")},
                {"value": "no_binari", "label": t("No binari", "No binario", "Non-binary")},
                {"value": "prefereixo_no_dir", "label": t("Prefereixo no dir-ho", "Prefiero no decirlo", "Prefer not to say")},
                {"value": "altre", "label": t("Altre", "Otro", "Other")},
            ],
        },
        {
            "field": "dominant_hand",
            "type": "select",
            "required": True,
            "label": t("Mà dominant", "Mano dominante", "Dominant hand"),
            "options": [
                {"value": "dreta", "label": t("Dreta", "Derecha", "Right")},
                {"value": "esquerra", "label": t("Esquerra", "Izquierda", "Left")},
                {"value": "ambdues", "label": t("Ambdues", "Ambas", "Both")},
            ],
        },
        {
            "field": "visual_correction",
            "type": "select",
            "required": True,
            "label": t("Fas servir correcció visual?", "¿Usas corrección visual?", "Do you use visual correction?"),
            "options": [
                {"value": "no", "label": t("No", "No", "No")},
                {"value": "ulleres", "label": t("Ulleres", "Gafas", "Glasses")},
                {"value": "lentilles", "label": t("Lentilles", "Lentillas", "Contact lenses")},
                {"value": "operacio", "label": t("Operació de vista", "Operación de vista", "Eye surgery")},
                {"value": "altres", "label": t("Altres", "Otros", "Other")},
            ],
        },
        {
            "field": "previous_vr_discomfort",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_DISCOMFORT_FREQ,
            "label": t(
                "Has tingut mareig o malestar en experiències de realitat virtual?",
                "¿Has tenido mareo o malestar en experiencias de realidad virtual?",
                "Have you felt dizziness or discomfort in virtual reality experiences?",
            ),
        },
        {
            "field": "videogame_experience",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_EXPERIENCE,
            "label": t(
                "Indica el teu nivell d'experiència i coneixement en videojocs.",
                "Indica tu nivel de experiencia y conocimiento en videojuegos.",
                "Indicate your level of experience and knowledge of video games.",
            ),
        },
        {
            "field": "vr_experience",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_EXPERIENCE,
            "label": t(
                "Indica el teu nivell d'experiència i coneixement en realitat virtual.",
                "Indica tu nivel de experiencia y conocimiento en realidad virtual.",
                "Indicate your level of experience and knowledge of virtual reality.",
            ),
        },
        {
            "field": "computer_experience",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_EXPERIENCE,
            "label": t(
                "Indica el teu nivell d'experiència i coneixement amb ordinadors.",
                "Indica tu nivel de experiencia y conocimiento con ordenadores.",
                "Indicate your level of experience and knowledge with computers.",
            ),
        },
        {
            "field": "videogame_frequency",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_FREQUENCY,
            "label": t(
                "Amb quina freqüència jugues a videojocs?",
                "¿Con qué frecuencia juegas a videojuegos?",
                "How often do you play video games?",
            ),
        },
        {
            "field": "vr_frequency",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_FREQUENCY,
            "label": t(
                "Amb quina freqüència fas servir realitat virtual?",
                "¿Con qué frecuencia usas realidad virtual?",
                "How often do you use virtual reality?",
            ),
        },
        {
            "field": "computer_frequency",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_FREQUENCY,
            "label": t(
                "Amb quina freqüència fas servir ordinadors o dispositius digitals?",
                "¿Con qué frecuencia usas ordenadores o dispositivos digitales?",
                "How often do you use computers or digital devices?",
            ),
        },
        {
            "field": "emotion_recognition_experience",
            "type": "select",
            "required": False,
            "label": t(
                "Has fet abans alguna prova de reconeixement emocional o expressions facials?",
                "¿Has hecho antes alguna prueba de reconocimiento emocional o expresiones faciales?",
                "Have you done emotion recognition or facial expression tests before?",
            ),
            "options": [
                {"value": "si", "label": t("Sí", "Sí", "Yes")},
                {"value": "no", "label": t("No", "No", "No")},
                {"value": "no_ho_se", "label": t("No ho sé", "No lo sé", "I don't know")},
            ],
        },
        {
            "field": "initial_emotional_state",
            "type": "select",
            "required": False,
            "label": t(
                "Com et sents abans de començar la prova?",
                "¿Cómo te sientes antes de empezar la prueba?",
                "How do you feel before starting the test?",
            ),
            "options": [
                {"value": "tranquil", "label": t("Tranquil/a", "Tranquilo/a", "Calm")},
                {"value": "nervios", "label": t("Nerviós/a", "Nervioso/a", "Nervous")},
                {"value": "cansat", "label": t("Cansat/da", "Cansado/a", "Tired")},
                {"value": "concentrat", "label": t("Concentrat/da", "Concentrado/a", "Focused")},
                {"value": "indiferent", "label": t("Indiferent", "Indiferente", "Indifferent")},
                {"value": "altre", "label": t("Altre", "Otro", "Other")},
            ],
        },
        {
            "field": "initial_comments",
            "type": "textarea",
            "required": False,
            "label": t(
                "Vols afegir algun comentari abans de començar?",
                "¿Quieres añadir algún comentario antes de empezar?",
                "Would you like to add any comments before starting?",
            ),
        },
    ],
}

POST_SCENARIO = {
    "name": "post_scenario_presence_v1",
    "moment": "after_scenario",
    "title": t(
        "Formulari posterior a l'escenari",
        "Formulario posterior al escenario",
        "Post-scenario form",
    ),
    "description": t(
        "Mesura de presència, realisme, implicació, tensió, comoditat, dificultat i malestar físic després de cada escenari.",
        "Medida de presencia, realismo, implicación, tensión, comodidad, dificultad y malestar físico después de cada escenario.",
        "Measures presence, realism, involvement, tension, comfort, difficulty and physical discomfort after each scenario.",
    ),
    "fields": [
        {
            "field": "session_id",
            "type": "hidden",
            "required": True,
            "label": t("ID de la sessió", "ID de la sesión", "Session ID"),
        },
        {
            "field": "scenario_id",
            "type": "hidden",
            "required": True,
            "label": t("Escenari realitzat", "Escenario realizado", "Scenario completed"),
        },
        {
            "field": "presence_involvement",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_NONE_EXTREME,
            "label": t(
                "Fins a quin punt t'has sentit implicat/da en l'experiència de l'entorn virtual?",
                "¿Hasta qué punto te has sentido implicado/a en la experiencia del entorno virtual?",
                "To what extent did you feel involved in the virtual environment experience?",
            ),
        },
        {
            "field": "real_world_consistency",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_NONE_EXTREME,
            "label": t(
                "Fins a quin punt l'experiència a l'entorn virtual t'ha semblat coherent amb experiències del món real?",
                "¿Hasta qué punto la experiencia en el entorno virtual te ha parecido coherente con experiencias del mundo real?",
                "To what extent did the virtual environment experience seem consistent with real-world experiences?",
            ),
        },
        {
            "field": "visual_involvement",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_NONE_EXTREME,
            "label": t(
                "Fins a quin punt els aspectes visuals de l'entorn t'han ajudat a sentir-te dins de l'experiència?",
                "¿Hasta qué punto los aspectos visuales del entorno te ayudaron a sentirte dentro de la experiencia?",
                "To what extent did the visual aspects of the environment help you feel immersed in the experience?",
            ),
        },
        {
            "field": "spatial_movement_sense",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_NONE_EXTREME,
            "label": t(
                "Fins a quin punt has tingut la sensació que els objectes o elements de l'entorn ocupaven un espai real al teu voltant?",
                "¿Hasta qué punto tuviste la sensación de que los objetos o elementos del entorno ocupaban un espacio real a tu alrededor?",
                "To what extent did you feel that the objects or elements of the environment occupied real space around you?",
            ),
        },
        {
            "field": "environment_realism",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_NONE_EXTREME,
            "label": t(
                "Fins a quin punt has percebut l'entorn virtual com a realista?",
                "¿Hasta qué punto percibiste el entorno virtual como realista?",
                "To what extent did you perceive the virtual environment as realistic?",
            ),
        },
        {
            "field": "attention_focus",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_NONE_EXTREME,
            "label": t(
                "Fins a quin punt has pogut mantenir l'atenció durant la prova?",
                "¿Hasta qué punto pudiste mantener la atención durante la prueba?",
                "To what extent could you maintain attention during the test?",
            ),
        },
        {
            "field": "emotional_activation",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_NONE_EXTREME,
            "label": t(
                "Fins a quin punt l'escenari t'ha generat alguna reacció emocional?",
                "¿Hasta qué punto el escenario te generó alguna reacción emocional?",
                "To what extent did the scenario generate any emotional reaction?",
            ),
        },
        {
            "field": "perceived_tension",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_NONE_EXTREME,
            "label": t(
                "Fins a quin punt has percebut tensió o incomoditat durant l'escenari?",
                "¿Hasta qué punto percibiste tensión o incomodidad durante el escenario?",
                "To what extent did you perceive tension or discomfort during the scenario?",
            ),
        },
        {
            "field": "comfort",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_NONE_EXTREME,
            "label": t(
                "Fins a quin punt t'has sentit còmode/a durant l'experiència?",
                "¿Hasta qué punto te has sentido cómodo/a durante la experiencia?",
                "To what extent did you feel comfortable during the experience?",
            ),
        },
        {
            "field": "difficulty_controls",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_DIFFICULTY,
            "label": t(
                "Fins a quin punt t'ha resultat difícil utilitzar els controls o respondre dins de l'entorn?",
                "¿Hasta qué punto te resultó difícil usar los controles o responder dentro del entorno?",
                "To what extent was it difficult to use the controls or respond within the environment?",
            ),
        },
        {
            "field": "cybersickness",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_NONE_EXTREME,
            "label": t(
                "Has notat mareig, nàusees, fatiga visual o malestar físic?",
                "¿Has notado mareo, náuseas, fatiga visual o malestar físico?",
                "Did you notice dizziness, nausea, visual fatigue or physical discomfort?",
            ),
        },
        {
            "field": "perceived_emotion_environment",
            "type": "select",
            "required": False,
            "label": t(
                "Quina emoció associes principalment amb aquest escenari?",
                "¿Qué emoción asocias principalmente con este escenario?",
                "Which emotion do you mainly associate with this scenario?",
            ),
            "options": [
                {"value": "tranquilitat", "label": t("Tranquil·litat", "Tranquilidad", "Calm")},
                {"value": "tensio", "label": t("Tensió", "Tensión", "Tension")},
                {"value": "por", "label": t("Por", "Miedo", "Fear")},
                {"value": "curiositat", "label": t("Curiositat", "Curiosidad", "Curiosity")},
                {"value": "incomoditat", "label": t("Incomoditat", "Incomodidad", "Discomfort")},
                {"value": "alegria", "label": t("Alegria", "Alegría", "Joy")},
                {"value": "neutralitat", "label": t("Neutralitat", "Neutralidad", "Neutrality")},
                {"value": "altre", "label": t("Altre", "Otro", "Other")},
            ],
        },
        {
            "field": "technical_issues",
            "type": "boolean",
            "required": False,
            "label": t(
                "Has tingut algun problema tècnic durant aquest escenari?",
                "¿Has tenido algún problema técnico durante este escenario?",
                "Did you have any technical issues during this scenario?",
            ),
        },
        {
            "field": "technical_issues_text",
            "type": "textarea",
            "required": False,
            "config": {"visible_if": {"field": "technical_issues", "equals": True}},
            "label": t(
                "Si has respost que sí, quin problema has tingut?",
                "Si has respondido que sí, ¿qué problema has tenido?",
                "If you answered yes, what issue did you have?",
            ),
        },
        {
            "field": "scenario_comments",
            "type": "textarea",
            "required": False,
            "label": t(
                "Vols afegir algun comentari sobre aquest escenari?",
                "¿Quieres añadir algún comentario sobre este escenario?",
                "Would you like to add any comments about this scenario?",
            ),
        },
    ],
}

FINAL_EXPERIMENT = {
    "name": "final_experiment_v1",
    "moment": "after_experiment",
    "title": t(
        "Formulari final de l'experiment",
        "Formulario final del experimento",
        "Final experiment form",
    ),
    "description": t(
        "Valoració global i comparativa dels escenaris.",
        "Valoración global y comparativa de los escenarios.",
        "Global and comparative assessment of the scenarios.",
    ),
    "fields": [
        {
            "field": "most_realistic_scenario",
            "type": "select",
            "required": True,
            "label": t(
                "Quin escenari t'ha semblat més realista?",
                "¿Qué escenario te ha parecido más realista?",
                "Which scenario seemed most realistic to you?",
            ),
            "options": SCENARIO_OPTIONS,
        },
        {
            "field": "most_tense_scenario",
            "type": "select",
            "required": True,
            "label": t(
                "Quin escenari t'ha generat més tensió o incomoditat?",
                "¿Qué escenario te ha generado más tensión o incomodidad?",
                "Which scenario generated the most tension or discomfort?",
            ),
            "options": SCENARIO_OPTIONS,
        },
        {
            "field": "easiest_scenario",
            "type": "select",
            "required": True,
            "label": t(
                "En quin escenari t'ha resultat més fàcil respondre?",
                "¿En qué escenario te ha resultado más fácil responder?",
                "In which scenario was it easiest to respond?",
            ),
            "options": SCENARIO_OPTIONS,
        },
        {
            "field": "hardest_scenario",
            "type": "select",
            "required": True,
            "label": t(
                "En quin escenari t'ha resultat més difícil respondre?",
                "¿En qué escenario te ha resultado más difícil responder?",
                "In which scenario was it hardest to respond?",
            ),
            "options": SCENARIO_OPTIONS,
        },
        {
            "field": "global_presence",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_NONE_EXTREME,
            "label": t(
                "En general, fins a quin punt t'has sentit present dins de l'experiència virtual?",
                "En general, ¿hasta qué punto te has sentido presente dentro de la experiencia virtual?",
                "Overall, to what extent did you feel present in the virtual experience?",
            ),
        },
        {
            "field": "global_comfort",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_NONE_EXTREME,
            "label": t(
                "En general, fins a quin punt t'has sentit còmode/a durant l'experiment?",
                "En general, ¿hasta qué punto te has sentido cómodo/a durante el experimento?",
                "Overall, to what extent did you feel comfortable during the experiment?",
            ),
        },
        {
            "field": "global_difficulty",
            "type": "likert_1_7",
            "required": True,
            "config": ANCHOR_DIFFICULTY,
            "label": t(
                "En general, fins a quin punt t'ha semblat difícil fer la prova?",
                "En general, ¿hasta qué punto te ha parecido difícil hacer la prueba?",
                "Overall, to what extent did the test seem difficult?",
            ),
        },
        {
            "field": "global_fatigue",
            "type": "likert_1_7",
            "required": False,
            "config": ANCHOR_NONE_EXTREME,
            "label": t(
                "En acabar, fins a quin punt et sents cansat/da?",
                "Al terminar, ¿hasta qué punto te sientes cansado/a?",
                "After finishing, to what extent do you feel tired?",
            ),
        },
        {
            "field": "final_comments",
            "type": "textarea",
            "required": False,
            "label": t(
                "Vols afegir algun comentari final sobre l'experiència?",
                "¿Quieres añadir algún comentario final sobre la experiencia?",
                "Would you like to add any final comments about the experience?",
            ),
        },
    ],
}

FORMS = [PRE_EXPERIMENT, POST_SCENARIO, FINAL_EXPERIMENT]


def _build_definition(form: dict, lang: str) -> FormDefinition:
    definition = FormDefinition(
        name=form["name"],
        title=_resolve(form["title"], lang),
        version="1",
        lang=lang,
        description=_resolve(form.get("description"), lang),
        moment=form.get("moment"),
        is_active=True,
    )
    for ordre, field in enumerate(form["fields"], start=1):
        options = [
            FormOption(
                label=_resolve(option["label"], lang),
                value=option["value"],
                ordre=opt_ordre,
            )
            for opt_ordre, option in enumerate(field.get("options", []), start=1)
        ]
        definition.fields.append(
            FormField(
                field=field["field"],
                label=_resolve(field["label"], lang),
                field_type=field["type"],
                ordre=ordre,
                required=field.get("required", True),
                config=_resolve(field.get("config"), lang),
                options=options,
            )
        )
    return definition


async def seed() -> None:
    async with AsyncSessionLocal() as db:
        await db.execute(delete(FormDefinition))
        await db.flush()

        count = 0
        for form in FORMS:
            for lang in LANGS:
                db.add(_build_definition(form, lang))
                count += 1

        await db.commit()
        print(f"Seeded {count} form definitions ({len(FORMS)} forms x {len(LANGS)} languages).")


if __name__ == "__main__":
    asyncio.run(seed())
