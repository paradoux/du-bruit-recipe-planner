# Du Bruit dans la Cuisine | Périmètre de la mission

**Projet proposé · Conseil recette et choix du matériel**

Un client sait ce qu’il veut cuisiner. Il lui reste à adapter la recette, à faire le point sur le matériel qu’il possède et à choisir ce qu’il lui manque. Le projet prolonge le conseil en boutique dans une conversation en français. Le client obtient une fiche de préparation adaptée à son projet et peut ouvrir la fiche du produit qui lui convient.

## Ce que le prototype doit permettre

- **Préparer la recette.** À partir d’une demande en français, afficher les ingrédients pour le nombre de pièces souhaité et le matériel à prévoir. Le client peut modifier la recette, la quantité et le budget dans la fiche.
- **Choisir un moule.** Comparer les modèles par prix, capacité, nombre de fournées et temps de cuisson estimé. Signaler les dépassements de budget et les écarts par rapport au temps disponible au four.
- **Utiliser son propre matériel.** Reconnaître un ustensile ou un substitut déclaré et suggérer un produit du catalogue pour chaque ustensile restant à vérifier. Calculer les fournées avec le moule du client et proposer une quantité réalisable si le temps est trop court.
- **Retrouver le produit.** Ouvrir sa fiche sur le site de Du Bruit dans la Cuisine pour consulter le prix et la disponibilité à jour.

## Jalons et livrables

| Jalon | Livrable | Calendrier indicatif |
| --- | --- | --- |
| **1. Prototype** | Fiche interactive avec deux recettes, deux moules et trois ustensiles du catalogue. Démo dans le Playground Alpic, code avec guide de démarrage et courte vidéo. | Une demi-journée |
| **2. Pilote** | Recommandations validées avec l’équipe e-commerce, catalogue marchand connecté en lecture et premiers essais sur une famille de recettes supplémentaire. | Une semaine après validation du prototype et accès au catalogue |
| **3. Bilan du pilote** | Synthèse des essais, des retours clients et des clics vers les fiches produit. Décision sur les prochaines familles de recettes à couvrir. | Après deux semaines d’essai |

Le premier jalon utilise un relevé des fiches publiques et fonctionne sans compte client. Le panier, le paiement et la réservation en boutique sont hors périmètre du prototype. Avant le pilote, l’équipe e-commerce valide les règles de recommandation et confirme les données catalogue accessibles.

## Validation du prototype

Dans Skybridge DevTools, les champs de budget du moule et de temps au four proposent chacun une valeur à saisir dans l’unité indiquée ou une option explicite si aucune contrainte n’est précisée.

Dans le Playground Alpic, lancer le premier scénario dans une nouvelle conversation, puis effectuer les suivants dans la fiche. Comparer chaque résultat à l’attendu et rejouer tout scénario corrigé.

| Scénario | Résultat attendu |
| --- | --- |
| Demander 24 madeleines salées, avec un saladier, un fouet et 20 € pour le moule. | La recette est doublée. Le moule Patisse à 19,95 € donne deux fournées. Le moule Lékué donne trois fournées. La fiche affiche les prix sans indiquer le budget restant. |
| Sélectionner le Lékué, puis indiquer un moule déjà possédé de 8 empreintes. | La sélection affiche trois fournées. Avec le moule déjà disponible, la fiche conserve trois fournées et affiche 0 € de dépense pour le moule. |
| Avec 24 madeleines, un budget de 18 € et 30 min au four, décocher le moule déjà possédé. | Aucun modèle ne satisfait les deux limites pour 24 pièces. Passer à 18 pièces permet deux fournées avec le Lékué à 16,95 €. |
| Choisir les madeleines au lemon curd, puis remettre le budget à 20 € et ouvrir le moule retenu. | La recette change en conservant la quantité et le matériel déclaré. Le lien ouvre la fiche du moule sélectionné. |
| Demander des madeleines au lemon curd avec un grand bol, une fourchette et un moule. | La fiche compte les deux substituts déclarés et suggère un zesteur. Cocher une râpe fine existante retire la suggestion. |

[Essayer le prototype dans le Playground Alpic](https://du-bruit-recipe-plan-9e77d48a.alpic.live/try)
