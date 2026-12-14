# n8n-nodes-rgpd-mask

An n8n community node for [RGPD Mask](https://www.rgpd-mask.fr). It masks the personal data in your prompts (names, emails, phone numbers, IBANs…) before they reach OpenAI, Anthropic, Mistral, Gemini or another AI provider, then restores it in the response.

[Installation](#installation) · [Setup](#setup) · [Usage](#usage) · [Options](#options) · [Limitations](#limitations) · [Errors](#errors) · [Compatibility](#compatibility) · [Resources](#resources) · [Development](#development)

## Installation

On a self-hosted n8n instance, open **Settings > Community nodes > Install** and enter `n8n-nodes-rgpd-mask`. See the [community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/).

## Setup

You need an RGPD Mask account ([free plan available](https://www.rgpd-mask.fr)) and an API key from the AI provider you want to use.

1. In your RGPD Mask dashboard, create a key dedicated to n8n. It starts with `rgpd_`.
2. Open its **Clés fournisseur** (provider keys) tab and save the API key of each provider you use. RGPD Mask stores them encrypted, never shows them again, and uses them for the requests of this RGPD Mask key only.
3. In n8n, create an **RGPD Mask API** credential and paste the RGPD Mask key into **RGPD Mask Key**.

Anyone holding this RGPD Mask key can spend your credits with the saved providers: keep it for n8n, and revoke it if it leaks. Its provider keys are deleted with it.

## Usage

**RGPD Mask Chat Model** is a chat model sub-node. Connect it to an **AI Agent**, a **Basic LLM Chain** or any node that takes a chat model, in place of OpenAI Chat Model, Anthropic Chat Model, Mistral Cloud Chat Model or Google Gemini Chat Model.

| Field | Description |
| --- | --- |
| AI Provider | OpenAI, Anthropic, Mistral, Google Gemini, DeepSeek, xAI, Perplexity, Groq, Cohere, Together AI, Fireworks AI, Cerebras, OpenRouter, Hugging Face, Scaleway or OVHcloud |
| Model | The chat models your provider key gives access to, loaded live from the provider |
| Options | Optional. Only the options the selected provider supports are shown |

The model receives tags such as `NAME_1` and `EMAIL_1` instead of the real values. In the response, the real values are back in place.

Detection cannot be perfect, especially for rare names or ambiguous words. Add always-masked values in your RGPD Mask dashboard when needed.

## Options

| Option | Providers |
| --- | --- |
| Maximum Number of Tokens, Timeout, Max Retries | All |
| Sampling Temperature, Top P | All but Anthropic (recent Claude models reject them) |
| Frequency Penalty | OpenAI, Mistral, Gemini, Groq, Cohere, Together AI, Fireworks AI, Cerebras, OpenRouter, Hugging Face |
| Presence Penalty | The same, plus Scaleway |
| Reasoning Effort | OpenAI, Gemini, DeepSeek, Groq, Cohere, Fireworks AI, Cerebras, Perplexity, OpenRouter, Hugging Face, Scaleway |
| Response Format (JSON) | All but Anthropic, xAI and OVHcloud |

Support was checked in each provider's documentation. Some models still reject an option (for example, reasoning effort on a model that does not reason): the provider then returns a `400` error.

## Limitations

- Anthropic is reached through its [OpenAI SDK compatibility layer](https://docs.claude.com/en/api/openai-sdk): prompt caching, extended thinking output and other Anthropic-only features are not available.
- Streaming is simulated: RGPD Mask restores the whole response before sending it, so it arrives at once.

## Errors

| Error | Cause |
| --- | --- |
| `401 missing_provider_key` | No key saved for the selected provider in the **Clés fournisseur** tab. The model list stays empty too |
| `401` | Invalid RGPD Mask key or provider key. The message says which one |
| `400` | Option rejected by the model |
| `402` | Inactive subscription |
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

Pushing a version tag (for example `0.2.0`) runs `.github/workflows/publish.yml`, which publishes the package to npm with provenance.

## License

[MIT](LICENSE.md)
