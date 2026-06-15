import type { ParticipantOut } from "../types/api";
import i18n from "../i18n";

const pendingValues = new Set(["", "na", "web_pending", "pending"]);

const labelKeys: Record<string, Record<string, string>> = {
  gender: {
    man: "participantProfile.choices.gender.man",
    woman: "participantProfile.choices.gender.woman",
    non_binary: "participantProfile.choices.gender.nonBinary",
    other: "participantProfile.choices.other",
    prefer_not_to_say: "participantProfile.choices.preferNotToSay",
  },
  country: {
    spain: "participantProfile.choices.country.spain",
    france: "participantProfile.choices.country.france",
    italy: "participantProfile.choices.country.italy",
    germany: "participantProfile.choices.country.germany",
    portugal: "participantProfile.choices.country.portugal",
    united_kingdom: "participantProfile.choices.country.unitedKingdom",
    netherlands: "participantProfile.choices.country.netherlands",
    other: "participantProfile.choices.other",
  },
  city: {
    barcelona: "Barcelona",
    lhospitalet: "L'Hospitalet",
    badalona: "Badalona",
    terrassa: "Terrassa",
    sabadell: "Sabadell",
    sant_cugat: "Sant Cugat",
    girona: "Girona",
    lleida: "Lleida",
    tarragona: "Tarragona",
    madrid: "Madrid",
    valencia: "Valencia",
    other: "participantProfile.choices.other",
  },
  area: {
    bachelor_student: "participantProfile.choices.area.bachelorStudent",
    master_student: "participantProfile.choices.area.masterStudent",
    phd_student: "participantProfile.choices.area.phdStudent",
    faculty: "participantProfile.choices.area.faculty",
    research: "participantProfile.choices.area.research",
    technical_professional: "participantProfile.choices.area.technicalProfessional",
    non_technical_professional: "participantProfile.choices.area.nonTechnicalProfessional",
    other: "participantProfile.choices.other",
  },
  education: {
    secondary: "participantProfile.choices.education.secondary",
    fp: "participantProfile.choices.education.fp",
    degree: "participantProfile.choices.education.degree",
    master: "participantProfile.choices.education.master",
    doctorate: "participantProfile.choices.education.doctorate",
    other: "participantProfile.choices.other",
  },
  exp_vr: {
    none: "participantProfile.choices.expVr.none",
    some: "participantProfile.choices.expVr.some",
    comfortable: "participantProfile.choices.expVr.comfortable",
    lots: "participantProfile.choices.expVr.lots",
    expert: "participantProfile.choices.expVr.expert",
  },
  dominant_hand: {
    right: "participantProfile.choices.dominantHand.right",
    left: "participantProfile.choices.dominantHand.left",
    ambidextrous: "participantProfile.choices.dominantHand.ambidextrous",
  },
  visual_correction: {
    none: "participantProfile.choices.visualCorrection.none",
    glasses: "participantProfile.choices.visualCorrection.glasses",
    contact_lenses: "participantProfile.choices.visualCorrection.contactLenses",
    surgery: "participantProfile.choices.visualCorrection.surgery",
    other: "participantProfile.choices.other",
  },
  vr_sickness: {
    never: "participantProfile.choices.vrSickness.never",
    sometimes: "participantProfile.choices.vrSickness.sometimes",
    often: "participantProfile.choices.vrSickness.often",
    very_often: "participantProfile.choices.vrSickness.veryOften",
  },
};

function formatChoice(field: keyof typeof labelKeys, value: string | null | undefined): string {
  const clean = value?.trim().toLowerCase();
  if (!clean || pendingValues.has(clean) || (clean.startsWith("web_") && clean.endsWith("pending"))) {
    return "-";
  }
  const key = labelKeys[field]?.[clean];
  return key ? i18n.t(key) : value ?? "-";
}

export function isParticipantRegistrationPending(participant: ParticipantOut): boolean {
  return (
    participant.age == null ||
    pendingValues.has(participant.gender ?? "") ||
    pendingValues.has(participant.country ?? "") ||
    pendingValues.has(participant.city ?? "") ||
    pendingValues.has(participant.area ?? "") ||
    pendingValues.has(participant.education ?? "") ||
    pendingValues.has(participant.exp_vr ?? "") ||
    pendingValues.has(participant.dominant_hand ?? "") ||
    pendingValues.has(participant.visual_correction ?? "") ||
    pendingValues.has(participant.vr_sickness ?? "")
  );
}

export function participantProfileRows(participant: ParticipantOut) {
  return [
    { label: i18n.t("participants.table.code"), value: participant.code },
    { label: i18n.t("participants.table.age"), value: participant.age == null ? "-" : String(participant.age) },
    { label: i18n.t("participantProfile.fields.gender"), value: formatChoice("gender", participant.gender) },
    { label: i18n.t("participantProfile.fields.country"), value: formatChoice("country", participant.country) },
    { label: i18n.t("participantProfile.fields.city"), value: formatChoice("city", participant.city) },
    { label: i18n.t("participantProfile.fields.area"), value: formatChoice("area", participant.area) },
    { label: i18n.t("participantProfile.fields.education"), value: formatChoice("education", participant.education) },
    { label: i18n.t("participantProfile.fields.expVr"), value: formatChoice("exp_vr", participant.exp_vr) },
    { label: i18n.t("participantProfile.fields.dominantHand"), value: formatChoice("dominant_hand", participant.dominant_hand) },
    {
      label: i18n.t("participantProfile.fields.visualCorrection"),
      value: formatChoice("visual_correction", participant.visual_correction),
    },
    { label: i18n.t("participantProfile.fields.vrSickness"), value: formatChoice("vr_sickness", participant.vr_sickness) },
  ];
}
