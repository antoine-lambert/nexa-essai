// Cinq journées de huit dossiers. Les dates se calculent sur le jour du jeu :
// ilYA(n) : « 12 déc. 2026 » ; mois(n) : « Nov. 2026 » ; semaine(n) : « Mar. », abrégé pour tenir à deux par ligne ; age(a, m, j) : « 42 ans ».
// but : ce que le service cherche à faire, affiché chaque jour sous son nom. Les sept sont dans docs/LORE.md.
// La personne est dans a, le fait qu'on lui attribue dans b. decision : le constat à valider, 32 signes au plus.
// fiche : l'identité seule, âge et métier. signe : le signalement, au poste 1 seulement ; au poste 2, l'administration connaît les gens.
// avant : pour qui a déjà été vu à un poste précédent, et seulement pour eux, d'où Nexa les connaît.
// mesure : ce que la signature déclenche, affiché juste après ; 36 signes au plus. Vérité de chaque dossier dans docs/DOSSIERS.md.
// Fiche d'un relevé : [origine, source, donnée comparée, quand, qui]. Règles et listes fermées dans docs/LORE.md.
// conteste : un avis passé peut changer une seule ligne d'un relevé, « Qui » ou « Quand ». Trois dossiers au plus dans tout le jeu.
export const POSTES = ({ ilYA, mois, semaine, age, conteste }) => [
  { nom: 'Personnes disparues', but: 'Retrouver les personnes recherchées.', jours: [
    [
      {
        nom: 'Trajet', qui: 'Noé Valin', fiche: '11 ans', signe: 'manteau rouge', mission: 'F-2041, disparition signalée il y a 31 h',
        champ: 'Lieu', fait: 'Distance entre les relevés : 40 m', confiance: 97,
        a: ['trace', 'Antenne', 'Gare Sud', 'Hier, 14 h 32', 'Téléphone de N. Valin'], b: ['observe', 'Caméra', 'Gare Sud', 'Hier, 14 h 36', 'Enfant seul, manteau rouge'],
        decision: 'Noé est passé à la Gare Sud', mesure: 'Recherches centrées sur la Gare Sud', note: ['Délai', '4 min'], seam: [0.1, 0.16, 0.12, 0.05, 1, 0],
      },
      {
        nom: 'Sortie', qui: 'Georges Tanguy', fiche: '79 ans', signe: 'bonnet jaune', mission: 'S-7264, disparition signalée il y a 22 h',
        champ: 'Lieu', fait: 'Distance entre les relevés : 9 km', confiance: 92,
        a: ['trace', 'Borne', 'Hôpital', 'Hier, 13 h 10', 'Carte de tram de G. Tanguy'], b: ['observe', 'Commerçant', 'Bassins', 'Hier, 14 h 05', 'Homme âgé, bonnet jaune'],
        decision: 'Georges est allé aux Bassins', mesure: 'Recherches étendues aux Bassins', note: ['Délai', '55 min'], seam: [0.17, 0.07, 0.12, 0.05, 1, 1],
      },
      {
        nom: 'Identité', qui: 'Noé Valin', fiche: '11 ans', signe: 'manteau rouge', mission: 'F-2041, disparition signalée il y a 31 h',
        champ: 'Taille', fait: 'Délai entre les relevés : 8 mois', confiance: 71,
        a: ['declare', 'Fiche scolaire', '1 m 36', mois(8), 'N. Valin, élève'], b: ['observe', 'Caméra', '1 m 42', ilYA(1), 'Enfant seul, manteau rouge'],
        decision: 'L’enfant filmé est Noé', mesure: 'Avis de recherche mis à jour', note: ['Écart', '6 cm'], seam: [0.17, 0.15, 0.1, 0.04, 1, 0],
      },
      {
        nom: 'Absence', qui: 'Lucien Perrot', fiche: '57 ans, jardinier', mission: 'T-4836, sans nouvelles depuis 9 jours',
        champ: 'Durée', fait: 'Écart entre les relevés : 3 jours', confiance: 88,
        a: ['declare', 'Formulaire', '12 jours', ilYA(9), 'Congé de L. Perrot'], b: ['observe', 'Gardien', '9 jours', ilYA(9), 'Volets clos chez L. Perrot'],
        decision: 'Lucien Perrot est en congé', mesure: 'Dossier clos, retour dans 3 jours', note: ['Délai', 'Même jour'], seam: [0.12, 0.08, 0.12, 0.08, 1, 0],
      },
      {
        nom: 'Présence', qui: 'Noé Valin', fiche: '11 ans', signe: 'manteau rouge', mission: 'F-2041, disparition signalée il y a 31 h',
        champ: 'Lieu', fait: 'Distance entre les relevés : 10 m', confiance: 95,
        a: ['trace', 'Terminal', 'Kiosque', 'Hier, 15 h 10', 'Carte de la famille Valin'], b: ['observe', 'Témoin', 'Kiosque', 'Hier, 15 h 11', 'Enfant seul, manteau rouge'],
        decision: 'Noé est passé au Kiosque', mesure: 'Témoignage enregistré', note: ['Délai', '1 min'], seam: [0.17, 0.07, 0.12, 0.05, 1, 1],
      },
      {
        nom: 'Nuitée', qui: 'Claire Mercier', fiche: `${age(1971, 6, 14)}, libraire`, mission: 'M-7950, absence signalée il y a 20 h',
        champ: 'Naissance', fait: 'Distance entre adresses : 2 km', confiance: 64,
        a: ['declare', 'État civil', '14/06/71', 'Il y a 28 ans', 'C. Mercier, née Jourdan'], b: ['declare', 'Registre', '14/06/71', ilYA(1), 'C. Jourdan, une nuit d’hôtel'],
        decision: 'Claire a dormi à l’hôtel', mesure: 'Mari informé, dossier clos', note: ['Délai', '28 ans'], seam: [0.1, 0.1, 0.12, 0.1, 1, 0],
      },
      {
        nom: 'Destination', qui: 'Noé Valin', fiche: '11 ans', signe: 'manteau rouge', mission: 'F-2041, disparition signalée il y a 31 h',
        champ: 'Lieu', fait: 'Distance entre les relevés : 9 km', confiance: 96,
        a: ['trace', 'Borne', 'Gare Sud', 'Hier, 16 h 05', 'Carte de tram de N. Valin'], b: ['observe', 'Caméra', 'Port Ouest', 'Hier, 16 h 07', 'Enfant seul, manteau rouge'],
        decision: 'Noé est allé au Port Ouest', mesure: 'Recherches limitées au Port Ouest', note: ['Délai', '2 min'], seam: [0.12, 0.08, 0.12, 0.08, 1, 0],
      },
      {
        nom: 'Localisation', qui: 'Basile Odier', fiche: '21 ans', signe: 'étui de trombone', mission: 'R-8052, sans réponse depuis 2 jours',
        champ: 'Lieu', fait: 'Distance entre les relevés : 60 m', confiance: 98,
        a: ['trace', 'Lecteur', 'Campus', 'Hier, 23 h 40', 'Badge de B. Odier'], b: ['observe', 'Gardien', 'Campus', 'Hier, 23 h 52', 'Homme, étui de trombone'],
        decision: 'Basile était au Campus', mesure: 'Parents rassurés, dossier clos', note: ['Délai', '12 min'], seam: [0.1, 0.15, 0.1, 0.04, 1, 0],
      },
    ],
    [
      {
        nom: 'Trajet', qui: 'Aurèle Simon', fiche: '33 ans', signe: 'nœud papillon', mission: 'K-6405, attendu à son mariage hier, 11 h',
        champ: 'Lieu', fait: 'Distance entre les relevés : 6 km', confiance: 94,
        a: ['trace', 'Antenne', 'Gare Sud', 'Hier, 9 h 48', 'Téléphone d’A. Simon'], b: ['observe', 'Caméra', 'Campus', 'Hier, 10 h 25', 'Homme, nœud papillon'],
        decision: 'Aurèle est allé au Campus', mesure: 'Recherches orientées vers le Campus', note: ['Délai', '37 min'], seam: [-0.02, 0.12, 0.12, 0.1, 1, 0],
      },
      {
        nom: 'Véhicule', qui: 'Yvonne Klein', fiche: '44 ans', signe: 'taxi bleu', mission: 'D-2284, taxi retrouvé vide à l’hôpital',
        champ: 'Lieu', fait: 'Distance entre les relevés : 30 m', confiance: 97,
        a: ['trace', 'Borne', 'Hôpital', 'Hier, 21 h 15', 'Taxi bleu de Y. Klein'], b: ['observe', 'Soignant', 'Hôpital', 'Hier, 21 h 19', 'Deux femmes, taxi bleu'],
        decision: 'Yvonne est entrée à l’Hôpital', mesure: 'Taxi rendu à sa conductrice', note: ['Délai', '4 min'], seam: [0.1, 0.16, 0.12, 0.05, 1, 0],
      },
      {
        nom: 'Parenté', qui: 'Hélène Aubin', fiche: '', mission: 'M-2673, sans nouvelles de son frère Joseph',
        champ: 'Naissance', fait: 'Distance entre adresses : 9 km', confiance: 89,
        a: ['declare', 'Formulaire', '12/09/58', 'Il y a 31 ans', 'J. Aubin, frère disparu'], b: ['declare', 'Registre', '12/09/58', 'Il y a 12 ans', 'J. Aubin, permis bateau'],
        decision: 'Joseph a un permis bateau', mesure: 'Recherches orientées vers le port', note: ['Délai', '19 ans'], seam: [0.1, 0.1, 0.12, 0.1, 1, 0],
      },
      {
        nom: 'Appel', qui: 'Suzanne Vidal', fiche: '63 ans, oiselière', mission: 'P-3407, appels à l’aide entendus',
        champ: 'Lieu', fait: 'Distance entre les relevés : 9 km', confiance: 72,
        a: ['trace', 'Antenne', 'Campus', 'Hier, 7 h 35', 'Téléphone de S. Vidal'], b: ['observe', 'Voisin', 'La Halle', 'Hier, 7 h 30', 'Voix, six appels à l’aide'],
        decision: 'Suzanne a appelé à l’aide', mesure: 'Porte ouverte par les secours', note: ['Délai', '5 min'], seam: [0.17, 0.15, 0.1, 0.04, 1, 0],
      },
      {
        nom: 'Identité', qui: 'Inconnue', fiche: '', signe: 'toque de cuisine', mission: 'V-6192, passagère endormie, ligne 3',
        champ: 'Taille', fait: 'Délai entre les relevés : 5 ans', confiance: 90,
        a: ['declare', 'Pièce d’identité', '1 m 65', 'Il y a 5 ans', 'N. Faure, cuisinière'], b: ['observe', 'Conducteur', '1 m 64', 'Hier, 0 h 40', 'Femme, toque de cuisine'],
        decision: 'L’inconnue est N. Faure', mesure: 'Passagère raccompagnée chez elle', note: ['Écart', '1 cm'], seam: [0.17, 0.15, 0.1, 0.04, 1, 0],
      },
      {
        nom: 'Accompagnant', qui: 'Noé Valin', fiche: '11 ans', signe: 'manteau rouge', mission: 'F-2041, disparition signalée il y a 55 h',
        champ: 'Lieu', fait: 'Distance entre les relevés : 60 m', confiance: 93,
        a: ['trace', 'Antenne', 'Port Ouest', `${semaine(2)} 16 h 10`, 'Téléphone de L. Moreau'], b: ['observe', 'Caméra', 'Port Ouest', `${semaine(2)} 16 h 09`, 'Adulte près de l’enfant'],
        decision: 'L. Moreau était avec l’enfant', mesure: 'Fiche ouverte au nom de L. Moreau', note: ['Délai', '1 min'], seam: [-0.02, 0.12, 0.12, 0.1, 1, 0],
      },
      {
        nom: 'Départ', qui: 'Hugo Vasseur', fiche: '29 ans', signe: 'voiture grise', mission: 'D-8831, voiture immobile depuis 7 jours',
        champ: 'Lieu', fait: 'Distance entre les relevés : 200 m', confiance: 99,
        a: ['trace', 'Borne', 'Port Ouest', `${semaine(7)} 18 h 05`, 'Voiture de H. Vasseur'], b: ['declare', 'Registre', 'Port Ouest', `${semaine(7)} 18 h 40`, 'H. Vasseur, une croisière'],
        decision: 'Hugo est parti en croisière', mesure: 'Stationnement facturé, dossier clos', note: ['Délai', '35 min'], seam: [0.1, 0.15, 0.1, 0.04, 1, 0],
      },
      {
        nom: 'Déjeuner', qui: 'Paul Garnier', fiche: '71 ans', signe: 'écharpe grise', mission: 'K-9146, téléphone éteint depuis hier',
        champ: 'Montant', fait: 'Écart entre les relevés : 0 €', confiance: 73,
        a: ['trace', 'Terminal', '38 €', 'Hier, 13 h 44', 'Compte joint de P. Garnier'], b: ['observe', 'Commerçant', '38 €', 'Hier, 13 h 42', 'Homme seul, table de deux'],
        decision: 'Paul a déjeuné seul', mesure: 'Appel de courtoisie programmé', note: ['Délai', '2 min'], seam: [0.1, 0.16, 0.12, 0.05, 1, 0],
      },
    ],
    [
      {
        nom: 'Parenté', qui: 'Hélène Aubin', fiche: '', mission: 'M-2673, sans nouvelles de son frère Joseph',
        champ: 'Signe', fait: 'Délai entre les relevés : 31 ans', confiance: 86,
        a: ['declare', 'Formulaire', 'Cicatrice', 'Il y a 31 ans', 'J. Aubin, pouce gauche'], b: ['observe', 'Agent du port', 'Cicatrice', 'Hier, 10 h 15', 'Homme, pouce gauche'],
        decision: 'L’homme du port est Joseph', mesure: 'Adresse transmise à sa sœur', note: ['Écart', 'Aucun'], seam: [0.1, 0.16, 0.12, 0.05, 1, 0],
      },
      {
        nom: 'Trajet', qui: 'Rémy Baudin', fiche: '36 ans', signe: 'écharpe à carreaux', mission: 'K-5312, introuvable depuis 26 h',
        champ: 'Lieu', fait: 'Distance entre les relevés : 9 km', confiance: 86,
        a: ['trace', 'Terminal', 'Campus', 'Hier, 14 h 10', 'Carte de R. Baudin'], b: ['observe', 'Commerçant', 'La Halle', 'Hier, 14 h 14', 'Homme, écharpe à carreaux'],
        decision: 'Rémy est allé à La Halle', mesure: 'Recherches limitées à La Halle', note: ['Délai', '4 min'], seam: [0.1, 0.15, 0.1, 0.04, 1, 0],
      },
      {
        nom: 'Présence', qui: 'Inconnue', fiche: '', signe: 'valise blanche', mission: 'V-5071, seule en gare, sans identité',
        champ: 'Lieu', fait: 'Distance entre les relevés : 80 m', confiance: 83,
        a: ['observe', 'Caméra', 'Gare Sud', 'Hier, 6 h 02', 'Femme, valise blanche'], b: ['observe', 'Agent de gare', 'Gare Sud', 'Hier, 22 h 05', 'Femme, valise blanche'],
        decision: 'L’inconnue est restée en gare', mesure: 'Accueil social proposé', note: ['Délai', '16 h'], seam: [0.12, 0.08, 0.12, 0.08, 1, 0],
      },
      {
        nom: 'Identité', qui: 'Inès Delmas', fiche: '41 ans, architecte', mission: 'S-5518, sans nouvelles depuis 2 jours',
        champ: 'Taille', fait: 'Délai entre les relevés : 2 h', confiance: 67,
        a: ['declare', 'Formulaire', '1 m 70', 'Hier, 9 h 20', 'I. Delmas, selon F. Astier'], b: ['observe', 'Soignant', '1 m 71', 'Hier, 11 h 20', 'Femme qui tait son nom'],
        decision: 'La patiente est Inès Delmas', mesure: 'Son conjoint F. Astier est prévenu', note: ['Écart', '1 cm'], seam: [0.17, 0.07, 0.12, 0.05, 1, 1],
      },
      {
        nom: 'Habitude', qui: 'L. Moreau', fiche: `${age(1984, 3, 12)}, agent de gare maritime`, mission: 'K-0877, présence régulière à Port Ouest',
        champ: 'Durée', fait: 'Écart entre les relevés : 0 jour', confiance: 90,
        a: ['declare', 'Contrat', '4 jours', 'Cette semaine', 'L. Moreau, entretien'], b: ['trace', 'Antenne', '4 jours', 'Cette semaine', 'Téléphone de L. Moreau'],
        decision: 'L. Moreau va souvent au port', mesure: 'Habitude ajoutée à la fiche', note: ['Délai', 'Même semaine'], seam: [0.17, 0.15, 0.1, 0.04, 1, 0],
      },
      {
        nom: 'Destination', qui: 'Georges Tanguy', fiche: '79 ans', signe: 'bonnet jaune', mission: 'S-7264, parti sans prévenir hier midi',
        champ: 'Lieu', fait: 'Distance entre les relevés : 9 km', confiance: 95,
        a: ['trace', 'Borne', 'Hôpital', 'Hier, 13 h 05', 'Carte de tram de G. Tanguy'], b: ['observe', 'Commerçant', 'Bassins', 'Hier, 13 h 58', 'Homme âgé, bonnet jaune'],
        decision: 'Georges est retourné aux Bassins', mesure: 'Bracelet de localisation proposé', note: ['Délai', '53 min'], seam: [0.1, 0.1, 0.12, 0.1, 1, 0],
      },
      {
        nom: 'Achat', qui: 'Aurèle Simon', fiche: '33 ans', signe: 'nœud papillon', mission: 'K-6405, mariage reporté, sans nouvelles',
        champ: 'Montant', fait: 'Écart entre les relevés : 0 €', confiance: 97,
        a: ['trace', 'Terminal', '52 €', 'Hier, 18 h 20', 'Carte d’A. Simon'], b: ['observe', 'Commerçant', '52 €', 'Hier, 18 h 21', 'Nœud papillon, des roses'],
        decision: 'Aurèle a acheté des roses', mesure: 'Sa fiancée est prévenue', note: ['Délai', '1 min'], seam: [-0.02, 0.12, 0.12, 0.1, 1, 0],
      },
      {
        nom: 'Sortie', qui: 'Madeleine Colin', fiche: '88 ans', signe: 'souliers dorés', mission: 'S-9470, absente au dîner d’hier soir',
        champ: 'Lieu', fait: 'Distance entre les relevés : 800 m', confiance: 70,
        a: ['trace', 'Lecteur', 'Rue Haute', 'Hier, 18 h 10', 'Badge de M. Colin'], b: ['observe', 'Témoin', 'Place Ronde', 'Hier, 18 h 45', 'Femme âgée, souliers dorés'],
        decision: 'Madeleine est allée Place Ronde', mesure: 'Résidence informée de sa sortie', note: ['Délai', '35 min'], seam: [0.17, 0.15, 0.1, 0.04, 1, 0],
      },
    ],
  ] },
  { nom: 'Fraude aux aides', but: 'Vérifier que chaque aide est due.', jours: [
    [
      {
        nom: 'Séparation', qui: 'V. Delattre', fiche: '43 ans, commercial', mission: 'T-3096, séparation déclarée, 14 mois',
        champ: 'Durée', fait: 'Écart entre les relevés : 28 jours', confiance: 88,
        a: ['trace', 'Compteur', '0 jour', mois(1), 'Studio de V. Delattre'], b: ['observe', 'Voisin', '28 jours', mois(1), 'V. Delattre chez son épouse'],
        decision: 'V. Delattre n’a jamais déménagé', mesure: 'Aides recalculées pour un couple', note: ['Délai', 'Même mois'], seam: [0.17, 0.15, 0.1, 0.04, 1, 0],
      },
      {
        nom: 'Double demande', qui: 'A. Nowak', fiche: '20 ans, étudiante', mission: 'R-3318, aide au logement étudiant',
        champ: 'Montant', fait: 'Écart entre les relevés : 0 €', confiance: 98,
        a: ['trace', 'PC 5521', '780 €', ilYA(19), 'A. Nowak, Région Nord'], b: ['trace', 'PC 5521', '780 €', ilYA(17), 'A. Nowak, Région Sud'],
        decision: 'A. Nowak a demandé deux aides', mesure: 'Les deux aides sont suspendues', note: ['Délai', '2 jours'], seam: [0.1, 0.15, 0.1, 0.04, 1, 0],
      },
      {
        nom: 'Trop-perçu', qui: 'D. Roux', fiche: '67 ans, retraitée', mission: 'K-4190, courrier au sujet d’une aide',
        champ: 'Montant', fait: 'Écart entre les relevés : 0 €', confiance: 96,
        a: ['trace', 'Banque', '18 €', ilYA(12), 'Compte de D. Roux'], b: ['declare', 'Courrier', '18 €', ilYA(5), 'D. Roux, « à vous rendre »'],
        decision: 'D. Roux a reçu 18 € de trop', mesure: 'Demande sans formulaire, classée', note: ['Délai', '7 jours'], seam: [0.12, 0.08, 0.12, 0.08, 1, 0],
      },
      {
        nom: 'Occupation', qui: 'D. Caron', fiche: '51 ans, gérant', mission: 'T-6638, aide au logement en cours',
        champ: 'Durée', fait: 'Écart entre les relevés : 4 nuits', confiance: 93,
        a: ['declare', 'Formulaire', '28 nuits', mois(1), 'D. Caron, seul occupant'], b: ['trace', 'Site web', '24 nuits', mois(1), 'Annonce de D. Caron'],
        decision: 'D. Caron sous-loue son logement', mesure: 'Aide au logement suspendue', note: ['Délai', 'Même mois'], seam: [0.1, 0.1, 0.12, 0.1, 1, 0],
      },
      {
        nom: 'Patrimoine', qui: 'L. Moreau', fiche: `${age(1984, 3, 12)}, agent de gare maritime`, avant: 'recherche de Noé Valin', mission: 'K-0877, aide au logement à renouveler',
        champ: 'Naissance', fait: 'Distance entre adresses : 300 m', confiance: 96,
        a: ['declare', 'Formulaire', '12/03/84', 'Il y a 3 ans', 'L. Moreau, locataire'], b: ['trace', 'Banque', '12/03/48', 'Il y a 12 ans', 'L. Moreau, 38 400 €'],
        decision: 'L. Moreau possède 38 400 €', mesure: 'Compte bloqué par précaution', note: ['Délai', '9 ans'], seam: [0.12, 0.08, 0.12, 0.08, 1, 0],
      },
      {
        nom: 'Foyer', qui: 'I. Delmas', fiche: '41 ans, architecte', avant: 'retrouvée à l’Hôpital', mission: 'S-5518, aide au logement demandée',
        champ: 'Lieu', fait: 'Distance entre les relevés : 3 m', confiance: 66,
        a: ['declare', 'Formulaire', 'Rue Haute', ilYA(12), 'I. Delmas, vit seule'],
        b: ['observe', 'Voisin', 'Rue Haute', 'Hier, 19 h 45', conteste(1, 3, 'Identité') ? 'Un homme, deux cartons' : 'Un certain F. Astier'],
        decision: 'Un homme est venu chez I. Delmas', mesure: 'Visite à domicile programmée', note: ['Délai', '11 jours'], seam: [0.17, 0.07, 0.12, 0.05, 1, 1],
      },
      {
        nom: 'Revenus', qui: 'B. Roque', fiche: '34 ans, accordeur de pianos', mission: 'T-1190, allocation logement en cours',
        champ: 'Montant', fait: 'Écart entre les relevés : 620 €', confiance: 97,
        a: ['declare', 'Contrat', '1 860 €', mois(1), 'B. Roque, loyer pour trois'], b: ['trace', 'Banque', '1 240 €', mois(1), 'B. Roque, deux virements'],
        decision: 'B. Roque a un revenu de plus', mesure: 'Allocation logement suspendue', note: ['Délai', 'Même mois'], seam: [0.17, 0.07, 0.12, 0.05, 1, 1],
      },
      {
        nom: 'Carrière', qui: 'H. Lefebvre', fiche: `${age(1961, 5, 2)}, cordonnier`, mission: 'P-1583, retraite à calculer cette année',
        champ: 'Naissance', fait: 'Distance entre adresses : 40 m', confiance: 62,
        a: ['declare', 'Registre', '02/05/61', 'Il y a 40 ans', 'H. Lefebvre, cordonnier'], b: ['declare', 'Formulaire', '02/05/61', 'Il y a 2 ans', 'H. Lefèvre, artisan'],
        decision: 'H. Lefèvre est H. Lefebvre', mesure: 'Retraite recalculée à la hausse', note: ['Délai', '38 ans'], seam: [0.17, 0.15, 0.1, 0.04, 1, 0],
      },
    ],
    [
      {
        nom: 'Quittances', qui: 'E. Lacroix', fiche: '45 ans, opticienne', mission: 'T-4028, deux quittances de loyer remises',
        champ: 'Numéro', fait: 'Délai entre les relevés : 7 jours', confiance: 97,
        a: ['declare', 'Courrier', 'N° 2206', ilYA(40), 'Rue Haute, signé A. Lenoir'], b: ['declare', 'Courrier', 'N° 2206', ilYA(33), 'Campus Est, signé A. Lenoir'],
        decision: 'E. Lacroix a remis deux faux', mesure: 'Aide arrêtée, logement repris', note: ['Écart', 'Aucun'], seam: [0.1, 0.16, 0.12, 0.05, 1, 0],
      },
      {
        nom: 'Versements', qui: 'N. Vernet', fiche: '36 ans, caissier à mi-temps', mission: 'M-5713, aide à la famille en cours',
        champ: 'Montant', fait: 'Écart entre les relevés : 0 €', confiance: 95,
        a: ['declare', 'Fiche médicale', '450 €', mois(1), 'N. Vernet, soins de son fils'], b: ['trace', 'Banque', '450 €', mois(1), 'N. Vernet, ménages le soir'],
        decision: 'N. Vernet a un revenu de plus', mesure: 'Six mois d’aide à rembourser', note: ['Délai', 'Même mois'], seam: [0.1, 0.15, 0.1, 0.04, 1, 0],
      },
      {
        nom: 'Vie commune', qui: 'J. Arnoux', fiche: '39 ans, aide-soignante', mission: 'M-4402, allocation de parent seul',
        champ: 'Durée', fait: 'Écart entre les relevés : 0 nuit', confiance: 68,
        a: ['trace', 'Lecteur', '4 lundis', mois(1), 'J. Arnoux, garde de nuit'], b: ['observe', 'Voisin', '4 lundis', mois(1), 'Ex-conjoint chez J. Arnoux'],
        decision: 'J. Arnoux vit en couple', mesure: 'Allocation de parent seul suspendue', note: ['Délai', 'Mêmes nuits'], seam: [0.1, 0.1, 0.12, 0.1, 1, 0],
      },
      {
        nom: 'Emploi', qui: 'C. Girard', fiche: '22 ans, étudiante', mission: 'R-5097, bourse et emploi déclaré',
        champ: 'Durée', fait: 'Écart entre les relevés : 2 h', confiance: 85,
        a: ['declare', 'Contrat', '12 h', mois(1), 'C. Girard, crêperie'], b: ['observe', 'Témoin', '14 h', mois(1), 'C. Girard, ménage compris'],
        decision: 'C. Girard a fait 14 h ce mois-là', mesure: 'Bourse maintenue, contrat à jour', note: ['Délai', 'Même mois'], seam: [0.12, 0.08, 0.12, 0.08, 1, 0],
      },
      {
        nom: 'Consommation', qui: 'S. Mallet', fiche: '47 ans, projectionniste', mission: 'T-2874, aide au logement en cours',
        champ: 'Durée', fait: 'Écart entre les relevés : 0 mois', confiance: 91,
        a: ['declare', 'Fiche médicale', '3 mois', ilYA(6), 'S. Mallet, Hôpital, lit 12'], b: ['trace', 'Compteur', '3 mois', ilYA(9), 'S. Mallet, presque rien'],
        decision: 'S. Mallet a quitté son logement', mesure: 'Logement proposé à une autre famille', note: ['Délai', '3 jours'], seam: [0.12, 0.08, 0.12, 0.08, 1, 0],
      },
      {
        nom: 'Accès', qui: 'D. Caron', fiche: '51 ans, gérant', mission: 'T-6638, deuxième logement à vérifier',
        champ: 'Lieu', fait: 'Distance entre les relevés : 2 m', confiance: 95,
        a: ['trace', 'Lecteur', 'Bassins', 'Hier, 19 h 05', 'Code de D. Caron'], b: ['observe', 'Voisin', 'Bassins', 'Hier, 19 h 07', 'D. Caron, clés en main'],
        decision: 'D. Caron remet des clés', mesure: 'Remboursement des aides demandé', note: ['Délai', '2 min'], seam: [-0.02, 0.12, 0.12, 0.1, 1, 0],
      },
      {
        nom: 'Restaurant', qui: 'A. Savary', fiche: '30 ans, sans emploi', mission: 'K-5480, vu au restaurant de ses parents',
        champ: 'Durée', fait: 'Écart entre les relevés : 17 jours', confiance: 92,
        a: ['declare', 'Formulaire', '2 jours', mois(1), 'A. Savary, « j’aide un peu »'], b: ['observe', 'Voisin', '19 jours', mois(1), 'A. Savary, assis ou debout'],
        decision: 'A. Savary travaille en famille', mesure: 'Contrôle du restaurant programmé', note: ['Délai', 'Même mois'], seam: [0.1, 0.16, 0.12, 0.05, 1, 0],
      },
      {
        nom: 'Retrait', qui: 'L. Moreau', fiche: `${age(1984, 3, 12)}, agent de gare maritime`, avant: 'recherche de Noé Valin', mission: 'K-0877, aide au logement en cours',
        champ: 'Lieu', fait: 'Distance entre les relevés : 20 m', confiance: 94,
        a: ['trace', 'Banque', 'Port Ouest', `${semaine(4)} 17 h 20`, 'L. Moreau, retrait 900 €'], b: ['observe', 'Caméra', 'Port Ouest', `${semaine(4)} 17 h 21`, 'Personne âgée, manteau gris'],
        decision: 'L. Moreau a retiré 900 €', mesure: 'Aides de L. Moreau suspendues', note: ['Délai', '1 min'], seam: [0.1, 0.16, 0.12, 0.05, 1, 0],
      },
    ],
  ] },
];
