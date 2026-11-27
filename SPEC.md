# Du Bruit dans la Cuisine | Cadrage du projet

## En bref

Un client qui choisit une recette doit encore déterminer de quel matériel il a besoin. Ce prototype prolonge le conseil en boutique dans une conversation. À partir d'une recette, du nombre de pièces à préparer, du matériel déjà à la maison et du budget, le client obtient une liste adaptée et peut retrouver le produit sur le site marchand.

## Besoins

- Comprendre en français le projet du client, par exemple 24 madeleines salées avec un budget de 20 €.
- Adapter les quantités, identifier le matériel manquant et comparer deux moules par capacité, nombre de fournées et prix.
- Permettre de changer de quantité, de budget ou de moule dans la fiche. Si le client a déjà un moule, proposer d'indiquer sa capacité.
- Indiquer quand aucun moule ne respecte le budget. Le site marchand reste la référence pour le prix et la disponibilité.

## Périmètre et étapes

| Étape | Livrable | Durée indicative |
| --- | --- | --- |
| 1 · Prototype | Deux recettes de madeleines, deux moules du catalogue public, fiche interactive et liens produit. Démo Alpic et code reproductible localement. | Une demi-journée |
| 2 · Pilote | Valider les recommandations avec l'équipe e-commerce. Connecter le catalogue, tester une catégorie élargie et mesurer les clics vers les fiches produit. | Une semaine après accès au catalogue |
| 3 · Extension | Évaluer le pilote, puis décider d'ajouter des familles de recettes et, selon les données disponibles, la disponibilité en magasin. | À estimer après le pilote |

Le prototype utilise un relevé des fiches publiques. L'intégration au catalogue en temps réel et le panier sont prévus pour une étape ultérieure.

## Recette de validation

Exécuter les scénarios ci-dessous dans le Playground Alpic. Vérifier ensuite l'affichage et les interactions dans ChatGPT ou Claude si un client est disponible.

| Scénario | Résultat attendu |
| --- | --- |
| 24 madeleines salées, budget de 20 €, saladier et fouet déjà disponibles | Quantités doublées. Le moule à 12 empreintes donne deux fournées. Le moule à 9 empreintes donne trois fournées. |
| Ajouter un moule déjà possédé de 8 empreintes | Trois fournées. Le budget matériel recommandé passe à 0 €. |
| Abaisser le budget à 10 € | Les deux modèles sont signalés au-dessus du budget. La recette reste consultable. |
| Passer à la recette sucrée | La fiche affiche les ingrédients correspondants et conserve les contraintes du client. |

La photo et les liens renvoient aux fiches publiques de l'enseigne. Le prototype est réalisé dans le cadre de l'exercice Alpic.
