export const YEAR = "2026-2027";

export const formations = [
  { code: "SI", name: "Systèmes d'information" },
  { code: "GL", name: "Génie logiciel" },
  { code: "IA", name: "Intelligence artificielle" },
];

export const specialities = [
  { formation: "SI", code: "SI", name: "Systèmes d'information" },
  { formation: "SI", code: "CYBER", name: "Cybersécurité" },
  { formation: "GL", code: "GL", name: "Génie logiciel" },
  { formation: "GL", code: "MOBILE", name: "Développement mobile" },
  { formation: "IA", code: "IA", name: "Intelligence artificielle" },
  { formation: "IA", code: "DATA", name: "Science des données" },
];

export const groups = [
  { speciality: "SI", name: "SI-1" },
  { speciality: "SI", name: "SI-2" },
  { speciality: "CYBER", name: "CY-1" },
  { speciality: "CYBER", name: "CY-2" },
  { speciality: "GL", name: "GL-1" },
  { speciality: "GL", name: "GL-2" },
  { speciality: "MOBILE", name: "MOB-1" },
  { speciality: "MOBILE", name: "MOB-2" },
  { speciality: "IA", name: "IA-1" },
  { speciality: "IA", name: "IA-2" },
  { speciality: "DATA", name: "DATA-1" },
  { speciality: "DATA", name: "DATA-2" },
];

export const rooms = [
  { name: "Amphi A", capacity: 120 },
  { name: "Amphi B", capacity: 90 },
  { name: "Salle 101", capacity: 40 },
  { name: "Salle 102", capacity: 40 },
  { name: "Salle 201", capacity: 30 },
  { name: "Laboratoire IA", capacity: 25 },
];

export const teachers = [
  { firstName: "Karim", lastName: "Benali", email: "k.benali@estin.dz", department: "Informatique" },
  { firstName: "Nadia", lastName: "Haddad", email: "n.haddad@estin.dz", department: "Informatique" },
  { firstName: "Yacine", lastName: "Bouzid", email: "y.bouzid@estin.dz", department: "Informatique" },
  { firstName: "Lila", lastName: "Sahraoui", email: "l.sahraoui@estin.dz", department: "Mathématiques" },
  { firstName: "Omar", lastName: "Ferhat", email: "o.ferhat@estin.dz", department: "Informatique" },
  { firstName: "Samia", lastName: "Belkacem", email: "s.belkacem@estin.dz", department: "Réseaux" },
  { firstName: "Rachid", lastName: "Meziane", email: "r.meziane@estin.dz", department: "Informatique" },
  { firstName: "Ines", lastName: "Toumi", email: "i.toumi@estin.dz", department: "Intelligence artificielle" },
];

const studentNames: Array<[string, string]> = [
  ["Amine", "Mansouri"],
  ["Sara", "Bourenane"],
  ["Mohamed", "Zerrouki"],
  ["Yasmine", "Khelifi"],
  ["Ilyes", "Bensalem"],
  ["Nour", "Ait Ahmed"],
  ["Anis", "Belhadj"],
  ["Meriem", "Chaoui"],
  ["Walid", "Djebbar"],
  ["Rania", "Guerroudj"],
  ["Sofiane", "Hamdi"],
  ["Lina", "Kaci"],
  ["Bilal", "Lounis"],
  ["Aya", "Mebarki"],
  ["Houssem", "Naceri"],
  ["Kenza", "Ould Ali"],
  ["Zakaria", "Rahmani"],
  ["Sirine", "Saidi"],
  ["Adel", "Taleb"],
  ["Maya", "Yahiaoui"],
  ["Islam", "Boudja"],
  ["Farouk", "Chikhi"],
  ["Dounia", "El Hadi"],
  ["Ayoub", "Ghezal"],
];

export const students = studentNames.map(([firstName, lastName], index) => {
  const speciality = specialities[index % specialities.length];
  const group = groups.find((entry) => entry.speciality === speciality.code) ??
    groups[index % groups.length];
  return {
    firstName,
    lastName,
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase().replace(/[^a-z]/g, "")}@estin.dz`,
    studentNumber: `2026${String(index + 1).padStart(4, "0")}`,
    speciality: speciality.code,
    group: group.name,
  };
});

export type SeedSubject = {
  teacherEmail: string;
  title: string;
  description: string;
  problem: string;
  objectives: string;
  technologies: string;
  skills: string;
  conditions?: string;
  capacity: number;
  status: "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "CHANGES_REQUESTED" | "APPROVED" | "REFUSED" | "CLOSED";
  adminComment?: string;
  createdAt: string;
};

export const seedSubjects: SeedSubject[] = [
  {
    teacherEmail: "k.benali@estin.dz",
    title: "Prédiction du trafic urbain par apprentissage automatique",
    description:
      "Concevoir un service de prévision de la congestion routière à partir des données historiques et des capteurs de la ville de Constantine.",
    problem:
      "Les usagers perdent plusieurs heures par semaine dans les embouteillages faute d'anticipation.",
    objectives:
      "Produire des prévisions horaires fiables, une carte de chaleur des axes saturés et une API de consultation.",
    technologies: "Python, scikit-learn, FastAPI, PostgreSQL, React",
    skills: "Python, statistiques, séries temporelles, Git",
    capacity: 2,
    status: "APPROVED",
    createdAt: "2026-10-14T09:10:00Z",
  },
  {
    teacherEmail: "n.haddad@estin.dz",
    title: "Plateforme de télémédecine pour les zones rurales",
    description:
      "Développer une plateforme de prise de rendez-vous et de téléconsultation adaptée à une connexion internet limitée.",
    problem:
      "Les habitants des zones rurales parcourent de longues distances pour une consultation médicale simple.",
    objectives:
      "Permettre la prise de rendez-vous, la téléconsultation et le suivi des ordonnances avec une interface légère.",
    technologies: "Next.js, PostgreSQL, WebRTC, Tailwind",
    skills: "JavaScript, conception de bases de données, UX",
    capacity: 1,
    status: "APPROVED",
    createdAt: "2026-10-14T10:30:00Z",
  },
  {
    teacherEmail: "y.bouzid@estin.dz",
    title: "Détection de fraude bancaire en temps réel",
    description:
      "Mettre en place un moteur de détection d'anomalies sur des flux de transactions bancaires simulés.",
    problem:
      "Les règles statiques génèrent trop de faux positifs et ne s'adaptent pas aux nouvelles fraudes.",
    objectives:
      "Comparer plusieurs modèles non supervisés et livrer un tableau de bord d'alertes explicables.",
    technologies: "Python, Kafka, scikit-learn, Streamlit",
    skills: "Machine learning, streaming, analyse de données",
    capacity: 2,
    status: "APPROVED",
    createdAt: "2026-10-15T08:45:00Z",
  },
  {
    teacherEmail: "l.sahraoui@estin.dz",
    title: "Système de recommandation de parcours universitaires",
    description:
      "Proposer aux nouveaux étudiants un parcours adapté à leurs résultats, leurs intérêts et les capacités de l'établissement.",
    problem:
      "L'orientation actuelle repose sur des entretiens courts et manque d'objectivité.",
    objectives:
      "Construire un moteur de recommandation explicable et une interface de simulation pour le conseiller pédagogique.",
    technologies: "Python, pandas, scikit-learn, Next.js",
    skills: "Data science, probabilités, développement web",
    capacity: 1,
    status: "APPROVED",
    createdAt: "2026-10-16T13:20:00Z",
  },
  {
    teacherEmail: "o.ferhat@estin.dz",
    title: "Chatbot d'orientation pour les nouveaux bacheliers",
    description:
      "Créer un assistant conversationnel qui répond aux questions sur les filières, les prérequis et les procédures d'inscription.",
    problem:
      "Le service de scolarité répond chaque été aux mêmes centaines de questions.",
    objectives:
      "Indexer la documentation officielle, répondre avec des sources et mesurer la qualité des réponses.",
    technologies: "Next.js, LLM, PostgreSQL, pgvector",
    skills: "NLP, React, bases vectorielles",
    capacity: 2,
    status: "SUBMITTED",
    createdAt: "2026-10-20T09:00:00Z",
  },
  {
    teacherEmail: "s.belkacem@estin.dz",
    title: "Gestion intelligente des files d'attente hospitalières",
    description:
      "Optimiser l'accueil des patients d'un hôpital public grâce à une file d'attente numérique et une estimation du temps d'attente.",
    problem:
      "L'attente non organisée provoque des files physiques et des tensions à l'accueil.",
    objectives:
      "Livrer une application de prise de ticket, un écran d'affichage et des statistiques de fréquentation.",
    technologies: "Next.js, PostgreSQL, WebSocket",
    skills: "Développement web, modélisation, ergonomie",
    capacity: 1,
    status: "SUBMITTED",
    createdAt: "2026-10-21T14:10:00Z",
  },
  {
    teacherEmail: "r.meziane@estin.dz",
    title: "Plateforme de gestion des projets de fin d'études",
    description:
      "Concevoir la plateforme institutionnelle qui dématérialise le processus PFE, de la proposition des sujets au dépôt du rapport de soutenance.",
    problem:
      "Le processus est aujourd'hui dispersé entre courriels, fichiers Excel et documents papier.",
    objectives:
      "Centraliser les sujets, les candidatures, les affectations, les documents et la programmation des soutenances.",
    technologies: "Next.js, TypeScript, PostgreSQL, Drizzle ORM, Tailwind",
    skills: "Architecture web, SQL, Git, tests automatisés",
    conditions: "Projet fil rouge du module Scrum : équipe de 5 étudiants.",
    capacity: 2,
    status: "UNDER_REVIEW",
    createdAt: "2026-10-22T08:00:00Z",
  },
  {
    teacherEmail: "i.toumi@estin.dz",
    title: "Analyse de sentiments des avis clients en dialecte algérien",
    description:
      "Constituer un jeu de données d'avis en arabe dialectal et évaluer des modèles de classification de sentiment.",
    problem:
      "Les modèles existants sont entraînés sur l'arabe standard et échouent sur le dialecte.",
    objectives:
      "Livrer un corpus annoté, une comparaison de modèles et une démonstration d'analyse en direct.",
    technologies: "Python, transformers, Hugging Face, Streamlit",
    skills: "NLP, Python, annotation de données",
    capacity: 2,
    status: "CHANGES_REQUESTED",
    adminComment:
      "Précisez la taille du corpus visé et la procédure d'annotation. Indiquez aussi comment les données seront stockées.",
    createdAt: "2026-10-23T11:30:00Z",
  },
  {
    teacherEmail: "k.benali@estin.dz",
    title: "Système de covoiturage universitaire",
    description:
      "Mettre en relation les étudiants d'un même trajet avec un système de réservation et de notation.",
    problem:
      "Les étudiants se déplacent souvent seuls alors que les trajets sont identiques.",
    objectives:
      "Proposer une application web de publication de trajets et de réservation avec suivi.",
    technologies: "React, Node.js, PostgreSQL",
    skills: "JavaScript, cartographie, UX",
    capacity: 1,
    status: "DRAFT",
    createdAt: "2026-11-02T16:40:00Z",
  },
  {
    teacherEmail: "n.haddad@estin.dz",
    title: "Tableau de bord énergétique pour bâtiments intelligents",
    description:
      "Visualiser et analyser la consommation énergétique d'un bâtiment à partir de capteurs simulés.",
    problem:
      "Les responsables ne disposent pas d'une vision consolidée de la consommation par étage.",
    objectives:
      "Collecter les mesures, détecter les anomalies et proposer des recommandations d'économie.",
    technologies: "Python, TimescaleDB, Grafana",
    skills: "IoT, séries temporelles, visualisation",
    capacity: 2,
    status: "REFUSED",
    adminComment:
      "Sujet trop proche d'un projet déjà réalisé l'an dernier. Proposez une problématique différente.",
    createdAt: "2026-10-18T10:00:00Z",
  },
  {
    teacherEmail: "y.bouzid@estin.dz",
    title: "Reconnaissance automatique de plaques d'immatriculation",
    description:
      "Détecter et lire les plaques algériennes sur des images de caméras de surveillance.",
    problem:
      "Le contrôle d'accès des parkings est encore manuel.",
    objectives:
      "Atteindre un taux de reconnaissance acceptable sur un jeu de test local.",
    technologies: "Python, OpenCV, YOLO",
    skills: "Vision par ordinateur, Python",
    capacity: 1,
    status: "CLOSED",
    createdAt: "2026-09-20T09:00:00Z",
  },
  {
    teacherEmail: "l.sahraoui@estin.dz",
    title: "Assistant vocal pour personnes malvoyantes",
    description:
      "Développer un assistant qui décrit l'environnement proche et lit les documents à haute voix.",
    problem:
      "Les outils existants ne sont pas adaptés à la langue arabe et au contexte local.",
    objectives:
      "Livrer un prototype mobile, une évaluation utilisateur et une documentation d'installation.",
    technologies: "Flutter, Python, TTS, OCR",
    skills: "Mobile, vision, accessibilité",
    capacity: 1,
    status: "APPROVED",
    createdAt: "2026-10-25T15:15:00Z",
  },
];
