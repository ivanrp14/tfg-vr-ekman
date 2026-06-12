import type { ParticipantOut } from "../types/api";

const pendingValues = new Set(["", "na", "web_pending", "pendent"]);

const labels: Record<string, Record<string, string>> = {
  genere: {
    home: "Home",
    dona: "Dona",
    no_binari: "No-binari",
    altre: "Altre",
    prefereixo_no_dir: "Prefereixo no dir-ho",
  },
  pais: {
    espanya: "Espanya",
    franca: "França",
    italia: "Itàlia",
    alemanya: "Alemanya",
    portugal: "Portugal",
    regne_unit: "Regne Unit",
    paisos_baixos: "Països Baixos",
    altres: "Altres",
  },
  ciutat: {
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
    valencia: "València",
    altres: "Altres",
  },
  ambit: {
    estudiant_grau: "Estudiant de grau",
    estudiant_master: "Estudiant de màster",
    estudiant_doctorat: "Estudiant de doctorat",
    professorat: "Professorat",
    recerca: "Personal de recerca",
    professional_tecnic: "Professional tècnic",
    professional_no_tecnic: "Professional no tècnic",
    altres: "Altres",
  },
  estudis: {
    secundaria: "Secundària o batxillerat",
    fp: "Formació professional",
    grau: "Grau universitari",
    master: "Màster",
    doctorat: "Doctorat",
    altres: "Altres",
  },
  exp_vr: {
    cap: "Cap",
    una_mica: "Una mica",
    em_defenso: "Em defenso",
    molta: "Molta",
    expert: "Soc experimentat/da",
  },
  ma_dominant: {
    dreta: "Dreta",
    esquerra: "Esquerra",
    ambidextre: "Ambidextre",
  },
  correccio_visual: {
    cap: "Cap",
    ulleres: "Ulleres",
    lents_contacte: "Lents de contacte",
    cirurgia: "Cirurgia refractiva",
    altres: "Altres",
  },
  mareig_vr: {
    mai: "Mai",
    alguna_vegada: "Alguna vegada",
    sovint: "Sovint",
    molt_sovint: "Molt sovint",
  },
};

function formatChoice(field: keyof typeof labels, value: string | null | undefined): string {
  const clean = value?.trim().toLowerCase();
  if (!clean || pendingValues.has(clean) || (clean.startsWith("web_") && clean.endsWith("pending"))) {
    return "-";
  }
  return labels[field]?.[clean] ?? value ?? "-";
}

export function isParticipantRegistrationPending(participant: ParticipantOut): boolean {
  return (
    participant.edat == null ||
    pendingValues.has(participant.genere ?? "") ||
    pendingValues.has(participant.pais ?? "") ||
    pendingValues.has(participant.ciutat ?? "") ||
    pendingValues.has(participant.ambit ?? "") ||
    pendingValues.has(participant.estudis ?? "") ||
    pendingValues.has(participant.exp_vr ?? "") ||
    pendingValues.has(participant.ma_dominant ?? "") ||
    pendingValues.has(participant.correccio_visual ?? "") ||
    pendingValues.has(participant.mareig_vr ?? "")
  );
}

export function participantProfileRows(participant: ParticipantOut) {
  return [
    { label: "Codi", value: participant.codi },
    { label: "Edat", value: participant.edat == null ? "-" : String(participant.edat) },
    { label: "Gènere", value: formatChoice("genere", participant.genere) },
    { label: "País", value: formatChoice("pais", participant.pais) },
    { label: "Ciutat", value: formatChoice("ciutat", participant.ciutat) },
    { label: "Àmbit", value: formatChoice("ambit", participant.ambit) },
    { label: "Estudis", value: formatChoice("estudis", participant.estudis) },
    { label: "Experiència VR", value: formatChoice("exp_vr", participant.exp_vr) },
    { label: "Mà dominant", value: formatChoice("ma_dominant", participant.ma_dominant) },
    {
      label: "Correcció visual",
      value: formatChoice("correccio_visual", participant.correccio_visual),
    },
    { label: "Mareig en VR", value: formatChoice("mareig_vr", participant.mareig_vr) },
  ];
}
