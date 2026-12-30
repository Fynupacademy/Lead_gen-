// Génération de l'email de prospection : un template par secteur (texte validé par
// Pierre-Olivier). Le secteur est déterminé une fois à la qualification (Module 1, voir
// qualify.ts) et stocké sur le lead ; ce module se contente de remplir le template
// correspondant, remplissage 100% déterministe (pas de paraphrase, pas de tiret cadratin).
// Un lead sans secteur enregistré est classifié à la volée via Claude, en secours.

import { callClaude } from "./anthropic.ts";

// Page de prospection (vidéo + plaquette-calculateur), indépendante du site FynUp.
const LIEN_URL = "https://video.fynup-consulting.ch";

const SIGNATURE = "Je vous souhaite une excellente journée,\n\nPierre-Olivier D’Oria\nFynUp Consulting\n+41 76 506 28 71";

export type Secteur = "batiment" | "alimentaire" | "personne" | "generique" | "restauration";
const KNOWN_SECTEURS: Secteur[] = ["batiment", "alimentaire", "personne", "generique", "restauration"];

const SUBJECTS: Record<Secteur, string> = {
  batiment: "Vos devis dictés depuis le chantier",
  restauration: "Vos marges et vos pertes sous contrôle",
  personne: "Moins de temps sur votre caisse",
  alimentaire: "Moins de pertes sur vos marchandises",
  generique: "Un outil fait pour votre entreprise",
};

export function subjectFor(secteur: string): string {
  return SUBJECTS[(secteur || "").toLowerCase() as Secteur] ?? SUBJECTS.generique;
}

// Structure commune (texte validé par Pierre-Olivier) : ouverture du métier, qui je suis (terrain
// d'abord, puis comptable de formation), résultat et outil, plaquette et site, question fermée.
// ¤ = espace insécable (évite un « : » ou un montant coupé en fin de ligne), converti par nb().
const QUI_JE_SUIS = `Je suis Pierre-Olivier D’Oria, de FynUp Consulting. Depuis plus de 20¤ans, je travaille sur le terrain dans la gestion opérationnelle et financière, avec des portefeuilles allant jusqu’à 15¤millions de chiffre d’affaires. Comptable de formation, je connais plusieurs secteurs, dont le commerce de détail et la restauration.

Je suis spécialisé dans l’optimisation de la rentabilité et la gestion saine de la trésorerie, pour développer vos affaires. Aujourd’hui, je vous aide aussi à gagner du temps avec des outils sur mesure.`;

function nb(text: string): string {
  return text.replaceAll("¤", String.fromCharCode(160));
}

// Moyen simple de refuser, dans le premier mail comme dans la relance. Une réponse « non » se
// classe « Ne plus contacter » dans l'app.
const NON_MERCI =
  "Et si ce n’est pas pour vous, un simple «¤non merci¤» suffit¤: je ne vous recontacterai plus.";

function build(ouverture: string, outil: string, question: string, page = "avec une courte vidéo et un exemple d’outil que j’ai réalisé, mon appli Devis Vocal"): string {
  return `Bonjour à toute l’équipe de {{NomEntreprise}},

${ouverture}

${QUI_JE_SUIS}

${outil}

Ma plaquette d’information, ${page}¤:
{{lien}}

Mon site¤:
www.fynup-consulting.ch

${question} Un simple «¤oui¤» en réponse suffit.

Pour une question ou un conseil, nous pouvons aussi en discuter sans engagement.

${NON_MERCI}

{{signature}}`;
}

// Résultat réel de la dernière mission (pertes de marchandises) : secteurs avec de la marchandise.
const RESULTAT_PERTES =
  "Un résultat concret¤: lors de ma dernière mission, j’ai réduit les pertes de marchandises de plus de 30¤%.";

const QUESTION_CHIFFRES = "Est-ce que je peux vous montrer un tableau de bord avec vos chiffres¤?";

const TEMPLATES: Record<Secteur, string> = {
  batiment: build(
    "Les journées de chantier sont déjà longues, et le soir il reste souvent les devis à faire.",
    `Concrètement¤: rien que les devis, à 5 par semaine et 30¤minutes chacun, c’est 2¤h¤30. Avec la facturation et le reste de l’administratif, vous y passez bien plus.

C’est pour ça que j’ai développé une appli vocale¤: vous dictez le devis sur place, depuis votre natel, et il est prêt à envoyer. La facturation est aussi dedans, tout est au même endroit.`,
    "Est-ce que je peux vous montrer l’appli sur un de vos devis¤?",
    "avec la démo de l’appli",
  ),

  alimentaire: build(
    "Entre les clients, les commandes et les livraisons, les invendus passent vite inaperçus.",
    `${RESULTAT_PERTES}

Je développe aussi des tableaux de bord¤: vous suivez vos ventes, vos stocks et vos marges au même endroit.`,
    QUESTION_CHIFFRES,
  ),

  restauration: build(
    "Entre le service, l’équipe et les commandes, il reste peu de temps pour regarder les chiffres.",
    `${RESULTAT_PERTES}

Je développe aussi des tableaux de bord¤: vous suivez vos coûts, vos marges et votre chiffre d’affaires au même endroit.`,
    QUESTION_CHIFFRES,
  ),

  personne: build(
    "Entre les rendez-vous, les prestations et la caisse, il reste peu de temps pour regarder les chiffres.",
    "Je développe aussi des tableaux de bord¤: votre chiffre d’affaires et vos encaissements au même endroit. Vous gagnez du temps sur le suivi de votre caisse.",
    QUESTION_CHIFFRES,
  ),

  generique: build(
    "Chaque entreprise travaille à sa façon, et les logiciels standards obligent souvent à s’adapter à l’outil.",
    `${RESULTAT_PERTES}

Je développe aussi des outils faits pour votre façon de travailler¤: devis, suivi financier, gestion des clients, tâches répétitives automatisées.`,
    "Est-ce que je peux vous montrer ce que cela donnerait chez vous¤?",
  ),
};

function classifyPrompt(nom: string, secteurHint: string, serviceCible: string): string {
  return `Tu classes un lead B2B dans un secteur d'activité pour choisir le bon template d'email
de prospection FynUp Consulting. Ne réponds qu'avec le mot-clé de catégorie, rien d'autre.

Lead à classer :
- Nom de l'entreprise : ${nom}
- Requête source (indice sur le secteur) : ${secteurHint || "non précisé"}
- Service FynUp jugé pertinent (indice secondaire) : ${serviceCible || "non précisé"}

Table de routage :
- batiment : peintre, sanitaire, carreleur, électricien, maçon, plâtrier, menuisier, artisan du bâtiment.
- alimentaire : boulangerie, boucherie, épicerie, fromagerie, primeur, commerce alimentaire.
- personne : coiffure, coiffeur, institut de beauté, salon, esthétique, spa (prestations + rendez-vous).
- restauration : restaurant, café, traiteur, bar.
- generique : tout le reste (garage, fleuriste, agence immobilière, consultant, salle de sport, petit commerce divers...).

Déduis le secteur à partir du nom de l'entreprise et de la requête source, même si la langue
est l'allemand ou l'italien (ex: "Bäckerei" = boulangerie = alimentaire, "Friseur" = coiffeur = personne).

Réponds STRICTEMENT avec un seul mot parmi : batiment, alimentaire, personne, restauration, generique.`;
}

async function classifySecteur(nom: string, secteurHint: string, serviceCible: string): Promise<Secteur> {
  if (!Deno.env.get("ANTHROPIC_API_KEY")) return "generique";
  try {
    const raw = await callClaude(classifyPrompt(nom, secteurHint, serviceCible), 10);
    const match = raw.trim().toLowerCase().match(/batiment|alimentaire|personne|restauration|generique/);
    return (match?.[0] as Secteur) ?? "generique";
  } catch (e) {
    console.error(`Erreur classification secteur pour ${nom}:`, e);
    return "generique";
  }
}

function fillTemplate(secteur: Secteur, nom: string): string {
  let text = TEMPLATES[secteur]
    .replace(/\{\{NomEntreprise\}\}/g, nom)
    .replace(/\{\{lien\}\}/g, LIEN_URL)
    .replace(/\{\{signature\}\}/g, SIGNATURE);
  // Filet de sécurité : zéro tiret cadratin toléré (règle absolue).
  text = text.replace(/—/g, ",");
  return nb(text);
}

export interface GeneratedEmail {
  subject: string;
  body: string;
  secteur: Secteur;
}

// Relance manuelle (7 jours après l'envoi, jamais automatique). Texte validé par Pierre-Olivier :
// ton doux, l'évolution vers l'IA, invitation à voir la page, prise de contact libre. Objet propre
// à chaque métier, sans « Re: » (un faux « Re: » est vu comme trompeur).
const RELANCE_OUVERTURE =
  "Je sais que vous êtes très sollicités par mail. C’est justement pour ça que j’ai créé mes services¤: vous faire gagner du temps, pas vous en prendre.";

const RELANCE_IA =
  "Les entreprises évoluent et se mettent progressivement à l’intelligence artificielle pour gagner du temps et en efficacité, avec des effets rapides au quotidien. Je l’utilise tous les jours et je peux vous aider à en profiter, sans vous compliquer la vie.";

const RELANCE_RESULTATS =
  "Je vous apporte des résultats concrets pour développer et optimiser vos affaires.";

// Seul moyen de contact écrit dans la relance (pas de lien de rendez-vous).
const RELANCE_EMAIL = "contact@fynup-consulting.ch";

const RELANCE_CONTACT =
  "Pour une question ou un conseil, je vous réponds sans engagement. Vous pouvez m’écrire à¤:";

const RELANCE_SIGNATURE =
  "Je vous souhaite une excellente journée,\n\nPierre-Olivier D’Oria\nFynUp Consulting\n+41 76 506 28 71\nwww.fynup-consulting.ch";

const VOIR_EXEMPLE = "ma plaquette et un exemple d’outil que j’ai réalisé";

const RELANCES: Record<Secteur, { subject: string; situation: string; voir: string }> = {
  batiment: {
    subject: "Au sujet de vos devis",
    situation: "Si les devis vous prennent du temps le soir",
    voir: "la démo de mon appli",
  },
  restauration: {
    subject: "Au sujet de vos marges",
    situation: "Si suivre vos coûts et vos marges vous prend du temps",
    voir: VOIR_EXEMPLE,
  },
  alimentaire: {
    subject: "Au sujet de vos pertes",
    situation: "Si les pertes et les stocks vous préoccupent",
    voir: VOIR_EXEMPLE,
  },
  personne: {
    subject: "Au sujet de votre caisse",
    situation: "Si le suivi de la caisse vous prend du temps",
    voir: VOIR_EXEMPLE,
  },
  generique: {
    subject: "Au sujet de votre gestion",
    situation: "Si certaines tâches vous prennent trop de temps",
    voir: VOIR_EXEMPLE,
  },
};

function relanceKey(secteur: string): Secteur {
  const key = (secteur || "").toLowerCase() as Secteur;
  return KNOWN_SECTEURS.includes(key) ? key : "generique";
}

export function relanceSubjectFor(secteur: string): string {
  return RELANCES[relanceKey(secteur)].subject;
}

export function generateRelance(nom: string, secteur: string): string {
  const r = RELANCES[relanceKey(secteur)];
  const text = `Bonjour à toute l’équipe de ${nom},

${RELANCE_OUVERTURE}

${RELANCE_IA}

${RELANCE_RESULTATS}

${r.situation}, je vous invite à regarder ${r.voir}¤:
${LIEN_URL}

${RELANCE_CONTACT}
${RELANCE_EMAIL}

${NON_MERCI}

${RELANCE_SIGNATURE}`;
  return nb(text.replace(/—/g, ","));
}

export async function generateEmail(
  nom: string,
  leadSecteur: string,
  secteurHint: string,
  serviceCible: string,
): Promise<GeneratedEmail> {
  const known = (leadSecteur || "").toLowerCase() as Secteur;
  const secteur = KNOWN_SECTEURS.includes(known) ? known : await classifySecteur(nom, secteurHint, serviceCible);

  return { subject: SUBJECTS[secteur], body: fillTemplate(secteur, nom), secteur };
}
