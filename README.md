# n8n-nodes-rgpd-mask

An n8n community node for [RGPD Mask](https://www.rgpd-mask.fr). It masks the personal data in your prompts (names, emails, phone numbers, IBANs…) before they reach OpenAI, Anthropic, Mistral, Gemini or another AI provider, then restores it in the response.

[Installation](#installation) · [Credentials](#credentials) · [Operations](#operations) · [Usage](#usage) · [Errors](#errors) · [Compatibility](#compatibility) · [Resources](#resources) · [Development](#development)

## Installation

On a self-hosted n8n instance, open **Settings > Community nodes > Install** and enter `n8n-nodes-rgpd-mask`. See the [community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/).

## Credentials

You need an RGPD Mask account ([free plan available](https://www.rgpd-mask.fr)) and an API key from the AI provider you want to use.

1. Create a key in your RGPD Mask dashboard. It starts with `rgpd_`.
2. In n8n, create an **RGPD Mask API** credential and paste it into **RGPD Mask Key**.
3. Add the API key of each provider you use. Turn on **Other Providers** to show the less common ones.

Your provider keys stay in your n8n credential. They are passed on to the provider with each request and never stored by RGPD Mask.

## Operations

**Generate a Response**: send a message to an AI model and return its response.

| Field | Description |
| --- | --- |
| AI Provider | OpenAI, Anthropic, Mistral, Google Gemini, DeepSeek, xAI, Perplexity, Groq, Cohere, Together AI, Fireworks AI, Cerebras, OpenRouter, Hugging Face, Scaleway or OVHcloud |
| Model | A model from the list, or a model ID |
| System Prompt | Optional. General instructions given to the model |
| Message | The text sent to the model |
| Options | Optional. Max Tokens and Temperature |

The node returns `text`, `model`, `inputTokens`, `outputTokens` and `stopReason`.

## Usage

To answer a customer email, add the node after your email trigger with this message:

```
Write a reply to this email from {{ $json.from }}: {{ $json.text }}
```

The model receives tags such as `NAME_1` and `EMAIL_1` instead of the real values. In `text`, the real values are back in place.

Detection cannot be perfect, especially for rare names or ambiguous words. Add always-masked values in your RGPD Mask dashboard when needed. Do not put personal data outside the message and the system prompt.

The node can also be used as a tool by an AI Agent.

## Errors

| Error | Cause |
| --- | --- |
| `Add the … API key to the RGPD Mask credential` | The key of the selected provider is missing |
| `401` | Invalid RGPD Mask key or provider key. The message says which one |
| `402` | Inactive subscription |
| `404` | Unknown model ID |
| `413` | Request larger than your plan allows |
| `429` | Rate limit or monthly quota reached |

## Compatibility

Tested with n8n 2.46.4.

## Resources

- [RGPD Mask](https://www.rgpd-mask.fr)
- [Step-by-step guide (in French)](https://www.rgpd-mask.fr/documentation/n8n)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)

## Development

```sh
npm install
npm run lint
npm run build && docker compose up -d        # http://localhost:5678
npm run build && docker compose restart n8n  # after each change
```

Pushing a version tag (for example `0.1.0`) runs `.github/workflows/publish.yml`, which publishes the package to npm with provenance.

## License

[MIT](LICENSE.md)
