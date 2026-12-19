# Thermos · maquettes (direction D · Calme)

Maquettes interactives de Thermos, conçues sur un canevas Claude Design. Toutes les données viennent du data room Brévane (arrêté au 01/12/2026), chiffres extraits dans `analysis/figures/`.

| Fichier | Écran |
|---|---|
| `Calme.dc.html` | Finance · Octave |
| `Clients.dc.html` | Clients · Lise |
| `Interventions.dc.html` | Interventions · Gaspard |
| `Equipes.dc.html` | Équipes · Maud |
| `Messages.dc.html` | Messages · Elie |
| `Main.dc.html`, `Thermique.dc.html`, `Bureau.dc.html` | Directions A, B et C, écartées |
| `canvas.json` | Disposition du canevas |

## Principe

Chaque département ouvre sur ce qui demande un humain : **À décider**, **À valider** (brouillons préparés par l’agent), **Confié aux agents** (routines activables). Après un séparateur, les onglets de données (tableau de bord, créances, planning, effectifs, boîtes) restent consultables sans encombrer l’écran.

Les validations sont des états locaux : rien n’est envoyé, aucun montant « récupéré » n’est inventé.

## Ouvrir les fichiers

Les fichiers `.dc.html` s’appuient sur le runtime du canevas Claude Design (`support.js`, absent de ce dépôt) : ils s’affichent dans le canevas, pas directement dans un navigateur.
