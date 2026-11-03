# n8n-nodes-rgpd-mask

Nœud n8n RGPD Mask : il masque les données personnelles de vos prompts (noms, e-mails, téléphones, IBAN…) avant leur envoi à OpenAI, Anthropic, Mistral, Gemini ou un autre fournisseur d'IA, puis les remet en place dans la réponse.

## Installation

Sur une instance n8n auto-hébergée : **Settings › Community nodes › Install**, puis saisissez `n8n-nodes-rgpd-mask`.

## Utilisation

1. Créez une clé dans votre tableau de bord RGPD Mask.
2. Ajoutez un credential **RGPD Mask API** : votre clé RGPD Mask et les clés API de vos fournisseurs d'IA (les moins courants apparaissent avec « Other Providers »).
3. Utilisez le nœud **RGPD Mask › Generate a response** à la place du nœud OpenAI, Anthropic, Mistral ou Gemini. Il renvoie `text`, `model`, `inputTokens`, `outputTokens` et `stopReason`.

Guide complet : https://rgpd-mask.fr/documentation/n8n

## Développement

Instance n8n locale (Community Edition) avec le nœud chargé depuis `dist/`. Le Compose du site (`website/`) et le proxy doivent tourner : n8n rejoint le réseau `rgpd-prompt` et joint le proxy à l'adresse `http://rgpd-proxy:8000`, à saisir dans le champ **Service URL** du credential.

```sh
npm install
npm run build && docker compose up -d        # http://localhost:5678
npm run build && docker compose restart n8n  # après chaque modification
npm run lint
```

Publication : `npm run release` crée le tag, que `.github/workflows/publish.yml` publie sur npm avec provenance (obligatoire pour la vérification n8n).
