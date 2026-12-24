// CONFIGURATION PRODUIT : MAIORIS Group Creative Audit.
// Un futur produit MAIORIS se décrit dans un fichier de même forme ; le moteur et les écrans ne changent pas.
export const PRODUCT = { id: 'creative-audit', name: 'Creative Audit', full: 'MAIORIS Group Creative Audit™', price: 750000 };

/** Secteurs d'intervention de MAIORIS, tels qu'ils figurent sur maioris.net : français, anglais, exemples. */
export const SECTORS = [
  ['Grande consommation et distribution', 'Consumer goods and retail', 'marques, distributeurs'],
  ['Services financiers', 'Financial services', 'banques, assurances, mobile money'],
  ['Télécommunications', 'Telecommunications', 'opérateurs'],
  ['Technologie', 'Technology', 'produits et services numériques'],
  ['Sport et divertissement', 'Sports and entertainment', 'clubs, événements, sponsors'],
  ['Services professionnels', 'Professional services', 'cabinets, agences, conseil']];

export const LEVELS = [
  { id: 'd', n: 'Direction' }, { id: 'm', n: 'Management créatif' }, { id: 'e', n: 'Exécutants' }];

export const SCALE = [
  { v: 1, n: 'Absent', d: 'La pratique n’existe pas ou dépend du hasard.' },
  { v: 2, n: 'Ponctuel', d: 'Elle existe chez certaines personnes, sans règle commune.' },
  { v: 3, n: 'Défini', d: 'Une règle existe, son application reste irrégulière.' },
  { v: 4, n: 'Appliqué', d: 'La règle est suivie dans la plupart des projets.' },
  { v: 5, n: 'Maîtrisé', d: 'Elle est suivie, mesurée et améliorée régulièrement.' }];

export const STAGES = [['brief', 'Brief'], ['strategie', 'Stratégie'], ['creation', 'Création'], ['validation', 'Validation'], ['production', 'Production'], ['diffusion', 'Diffusion']];

// q : affirmations notées de 1 à 5. levers : pistes d'action types, à adapter par le consultant.
export const DIMS = [
  { id: 'vision', n: 'Vision créative', d: 'L’ambition créative et son lien avec les objectifs de l’entreprise.',
    q: ['L’ambition créative existe par écrit.', 'Cette ambition est reliée aux objectifs commerciaux de l’année.', 'Les équipes savent l’expliquer avec leurs propres mots.', 'Elle sert à choisir les projets.', 'Elle est revue au moins une fois par an.'],
    levers: [['Formaliser la vision créative en une page', 'Atelier avec la direction, rédaction, validation, puis présentation aux équipes.', 4, 2, 'Vision écrite, validée et présentée'], ['Relier chaque projet majeur à un objectif de l’entreprise', 'Ajouter ce lien aux critères d’entrée d’un projet et refuser ceux qui n’en ont pas.', 3, 2, 'Part des projets reliés à un objectif']] },
  { id: 'brief', n: 'Qualité du brief', d: 'La clarté de la demande avant tout travail créatif.',
    q: ['Un format de brief unique est utilisé par tous les demandeurs.', 'Chaque brief contient un objectif mesurable.', 'La cible est précisée dans chaque brief.', 'Un brief incomplet est renvoyé avant le début du travail.', 'Le brief est discuté de vive voix avec l’équipe créative.'],
    levers: [['Installer un brief unique avec critères de recevabilité', 'Concevoir le format, former les demandeurs, renvoyer tout brief incomplet.', 4, 2, 'Part des briefs acceptés du premier coup'], ['Instaurer une réunion de cadrage courte pour les projets importants', 'Trente minutes entre demandeur et équipe créative avant tout lancement.', 3, 1, 'Nombre d’allers-retours par projet']] },
  { id: 'validation', n: 'Processus de validation', d: 'Qui décide, dans quel ordre et sous quel délai.',
    q: ['Le décideur final est nommé pour chaque type de projet.', 'Les validateurs interviennent dans un ordre connu.', 'Les validations respectent un délai maximal de réponse.', 'Les retours sont regroupés en une seule fois.', 'Les décisions mineures sont déléguées.'],
    levers: [['Nommer un décideur unique par type de projet et fixer un délai de réponse', 'Écrire la règle, la faire valider par la direction, la tester sur un projet pilote.', 5, 2, 'Délai moyen de validation'], ['Déléguer les validations mineures', 'Classer les livrables par niveau d’enjeu et confier les plus simples à l’équipe.', 4, 2, 'Part des validations déléguées']] },
  { id: 'organisation', n: 'Organisation et rôles', d: 'Les responsabilités, les priorités et la circulation des demandes.',
    q: ['Les demandes entrent par un point unique.', 'Les responsabilités de chacun sont écrites.', 'Les priorités sont arbitrées à une fréquence fixe.', 'La charge de travail de l’équipe est suivie.', 'Le partage du travail avec les partenaires extérieurs est clair.'],
    levers: [['Créer un point d’entrée unique des demandes', 'Un canal, un responsable, une règle de priorité connue de tous.', 4, 2, 'Part des demandes passant par le canal'], ['Tenir une revue hebdomadaire des priorités', 'Un rendez-vous fixe pour arbitrer, reporter ou arrêter des projets.', 3, 1, 'Nombre de projets ouverts en même temps']] },
  { id: 'marque', n: 'Système de marque', d: 'Les codes, gabarits et règles qui rendent la marque constante.',
    q: ['La plateforme de marque est utilisée au quotidien.', 'Les règles de la marque couvrent les usages réels.', 'Des gabarits existent pour les supports fréquents.', 'Les supports diffusés respectent ces règles.', 'Les fichiers de référence sont faciles à trouver.'],
    levers: [['Transformer la charte en système de gabarits', 'Partir des supports les plus produits et créer des modèles prêts à l’emploi.', 4, 4, 'Part des supports conformes'], ['Centraliser les fichiers de référence', 'Une bibliothèque unique, un responsable, une règle de mise à jour.', 3, 2, 'Temps de recherche d’un fichier']] },
  { id: 'outils', n: 'Outils et IA', d: 'L’équipement de l’équipe et le cadre d’usage de l’intelligence artificielle.',
    q: ['Les outils de création conviennent aux besoins.', 'L’avancement des projets est visible dans un outil partagé.', 'Les usages autorisés de l’IA sont définis.', 'Les règles de protection des données sont connues.', 'L’équipe est formée aux outils qu’elle utilise.'],
    levers: [['Définir un cadre d’usage de l’IA', 'Choisir les usages autorisés, leurs contrôles et les données interdites.', 3, 3, 'Usages encadrés et contrôlés'], ['Rendre l’avancement visible dans un outil unique', 'Un tableau partagé avec étape, responsable et date pour chaque projet.', 3, 2, 'Part des projets suivis dans l’outil']] },
  { id: 'competences', n: 'Compétences', d: 'Les capacités de l’équipe et leur développement.',
    q: ['Les compétences nécessaires à la stratégie sont identifiées.', 'L’équipe dispose d’un leadership créatif reconnu.', 'Du temps est réservé à la réflexion en amont.', 'Les retours reçus aident les personnes à progresser.', 'Un plan de développement des compétences existe.'],
    levers: [['Protéger un temps de conception chaque semaine', 'Une plage fixe sans réunion ni demande urgente.', 3, 1, 'Heures de conception effectivement protégées'], ['Installer un leadership créatif identifié', 'Clarifier qui porte l’exigence, interne ou externalisé, et avec quel mandat.', 5, 4, 'Mandat écrit et connu des équipes']] },
  { id: 'mesure', n: 'Mesure', d: 'La façon dont l’organisation apprend de ses créations.',
    q: ['Les indicateurs sont choisis avant le lancement.', 'Les résultats sont recueillis pour chaque campagne.', 'Une revue est tenue après chaque projet important.', 'Les enseignements modifient les projets suivants.', 'La direction reçoit un suivi régulier des résultats.'],
    levers: [['Fixer trois indicateurs dans chaque brief', 'Un indicateur d’activité, un de perception, un de résultat, choisis avant lancement.', 4, 2, 'Part des campagnes avec indicateurs'], ['Tenir une revue après chaque projet important', 'Ce qui a fonctionné, ce qui a échoué, ce qui change la prochaine fois.', 3, 1, 'Nombre de revues tenues']] }];

export const EV_TYPES = ['Questionnaire', 'Document', 'Entretien', 'Observation', 'Donnée chiffrée', 'Support créatif', 'Atelier'];
export const RELIAB = ['Forte', 'Moyenne', 'Faible'];
export const F_TYPES = [['weak', 'Faiblesse'], ['strength', 'Force'], ['opp', 'Opportunité']];
export const F_CLASS = [['cause', 'Cause probable'], ['symptom', 'Symptôme'], ['noise', 'Bruit']];

export const CHECKS = [
  ['src', 'Les sources et les chiffres cités ont été relus et vérifiés.'],
  ['hyp', 'Les hypothèses sont présentées comme telles et ne servent pas de preuve.'],
  ['share', 'Les constats ont été restitués aux parties prenantes avant la version finale.'],
  ['counter', 'Aucun contre-exemple factuel important ne reste sans réponse.'],
  ['conf', 'Les personnes et les sources confidentielles ne sont pas identifiables.']];

export const SECTIONS = [
  ['cover', 'Couverture'], ['summary', 'Synthèse exécutive'], ['context', 'Contexte de la mission'], ['method', 'Méthodologie de l’audit'],
  ['org', 'Évaluation de l’organisation'], ['score', 'Tableau de performance créative'], ['findings', 'Constats et preuves'], ['diag', 'Diagnostic stratégique'],
  ['opps', 'Opportunités prioritaires'], ['recos', 'Recommandations'], ['road', 'Feuille de route'], ['end', 'Conclusion exécutive']];

// Affirmations par défaut en anglais, pour les questionnaires envoyés à des clients anglophones.
export const Q_EN = {
 "vision": [
  "The creative ambition exists in writing.",
  "This ambition is linked to the year’s business objectives.",
  "Teams can explain it in their own words.",
  "It is used to choose projects.",
  "It is reviewed at least once a year."
 ],
 "brief": [
  "All requesters use a single brief format.",
  "Every brief contains a measurable objective.",
  "The audience is specified in every brief.",
  "An incomplete brief is sent back before work begins.",
  "The brief is discussed in person with the creative team."
 ],
 "validation": [
  "The final decision maker is named for each type of project.",
  "Approvers step in according to a known order.",
  "Approvals meet a maximum response time.",
  "Feedback is consolidated into a single round.",
  "Minor decisions are delegated."
 ],
 "organisation": [
  "Requests come in through a single point of entry.",
  "Everyone’s responsibilities are written down.",
  "Priorities are reviewed at a fixed frequency.",
  "The team’s workload is tracked.",
  "The division of work with external partners is clear."
 ],
 "marque": [
  "The brand platform is used day to day.",
  "Brand rules cover real uses.",
  "Templates exist for frequent materials.",
  "Released materials follow these rules.",
  "Reference files are easy to find."
 ],
 "outils": [
  "Creation tools meet the needs.",
  "Project progress is visible in a shared tool.",
  "Approved uses of AI are defined.",
  "Data protection rules are known.",
  "The team is trained on the tools it uses."
 ],
 "competences": [
  "The skills needed for the strategy are identified.",
  "The team has recognized creative leadership.",
  "Time is set aside for upstream thinking.",
  "The feedback received helps people improve.",
  "A skills development plan exists."
 ],
 "mesure": [
  "Indicators are chosen before launch.",
  "Results are collected for every campaign.",
  "A review is held after each major project.",
  "Lessons learned change the next projects.",
  "Leadership receives regular reporting on results."
 ]
};

// Questions ouvertes en fin de questionnaire.
export const OPEN = ['Quel est, selon vous, le principal frein au travail créatif ?', 'Donnez un exemple récent, avec les faits.', 'Que faudrait-il changer en premier ?'];
export const OPEN_EN = ['In your view, what is the main obstacle to creative work?', 'Give a recent example, with facts.', 'What should be changed first?'];

/** Version 2 de l'instrument : une seule idée par affirmation. Les projets qui ont déjà des réponses gardent les textes de la version 1. */
export const INSTRUMENT = 2, NOTICE = '2026-12';
export const LEGACY = {
 "vision-1": [
  "Une ambition créative est écrite et validée par la direction.",
  "A creative ambition is written down and approved by leadership."
 ],
 "vision-4": [
  "Elle sert à accepter ou à refuser des projets.",
  "It is used to accept or decline projects."
 ],
 "brief-3": [
  "La cible et le message principal sont précisés.",
  "The audience and main message are specified."
 ],
 "validation-3": [
  "Un délai maximal de réponse est fixé et respecté.",
  "A maximum response time is set and respected."
 ],
 "validation-4": [
  "Les retours sont regroupés et justifiés par rapport au brief.",
  "Feedback is consolidated and justified against the brief."
 ],
 "organisation-2": [
  "Les rôles et responsabilités sont écrits.",
  "Roles and responsibilities are written down."
 ],
 "organisation-4": [
  "La charge de l’équipe est connue et suivie.",
  "The team’s workload is known and tracked."
 ],
 "organisation-5": [
  "Le partage entre interne, agences et indépendants est clair.",
  "The split between in-house, agencies and freelancers is clear."
 ],
 "marque-1": [
  "La plateforme de marque est écrite et utilisée.",
  "The brand platform is written and used."
 ],
 "marque-2": [
  "Les règles visuelles et verbales couvrent les usages réels.",
  "Visual and verbal rules cover real uses."
 ],
 "marque-5": [
  "Les fichiers de référence sont à jour et faciles à trouver.",
  "Reference files are up to date and easy to find."
 ],
 "outils-1": [
  "Les outils de création et de suivi conviennent aux besoins.",
  "Creation and tracking tools meet the needs."
 ],
 "outils-4": [
  "Les règles sur les données, les droits et la qualité sont connues.",
  "Rules on data, rights and quality are known."
 ],
 "competences-4": [
  "Les retours de qualité font progresser les personnes.",
  "Quality feedback helps people improve."
 ],
 "mesure-5": [
  "La direction reçoit un suivi régulier et lisible.",
  "Leadership receives regular, readable reporting."
 ]
};
export const OPEN_OLD = ["Quel est, selon vous, le principal frein à la qualité ou à la rapidité du travail créatif ?", "In your view, what is the main obstacle to the quality or speed of creative work?"];
