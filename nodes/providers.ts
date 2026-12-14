// Providers relayed by RGPD Mask, in the order of the list. All are called in the OpenAI
// chat completions format (Anthropic through its OpenAI compatibility layer).
export const providers = [
	{ value: 'openai', name: 'OpenAI (GPT)' },
	{ value: 'anthropic', name: 'Anthropic (Claude)' },
	{ value: 'mistral', name: 'Mistral' },
	{ value: 'gemini', name: 'Google (Gemini)' },
	{ value: 'deepseek', name: 'DeepSeek' },
	{ value: 'xai', name: 'xAI (Grok)' },
	{ value: 'perplexity', name: 'Perplexity' },
	{ value: 'groq', name: 'Groq' },
	{ value: 'cohere', name: 'Cohere' },
	{ value: 'together', name: 'Together AI' },
	{ value: 'fireworks', name: 'Fireworks AI' },
	{ value: 'cerebras', name: 'Cerebras' },
	{ value: 'openrouter', name: 'OpenRouter' },
	{ value: 'huggingface', name: 'Hugging Face' },
	{ value: 'scaleway', name: 'Scaleway' },
	{ value: 'ovhcloud', name: 'OVHcloud' },
];

const all = providers.map((provider) => provider.value);

// Providers whose API documentation confirms each option (checked on 2026-12-14). An option is
// shown only for them, so that it cannot be sent to a provider that rejects or ignores it.
export const optionSupport = {
	// Anthropic: recent Claude models reject a temperature below 1 and any top P.
	temperature: all.filter((provider) => provider !== 'anthropic'),
	topP: all.filter((provider) => provider !== 'anthropic'),
	frequencyPenalty: [
		'openai',
		'mistral',
		'gemini',
		'groq',
		'cohere',
		'together',
		'fireworks',
		'cerebras',
		'openrouter',
		'huggingface',
	],
	presencePenalty: [
		'openai',
		'mistral',
		'gemini',
		'groq',
		'cohere',
		'together',
		'fireworks',
		'cerebras',
		'openrouter',
		'huggingface',
		'scaleway',
	],
	reasoningEffort: [
		'openai',
		'gemini',
		'deepseek',
		'groq',
		'cohere',
		'fireworks',
		'cerebras',
		'perplexity',
		'openrouter',
		'huggingface',
		'scaleway',
	],
	responseFormat: [
		'openai',
		'mistral',
		'gemini',
		'deepseek',
		'groq',
		'cohere',
		'together',
		'fireworks',
		'cerebras',
		'perplexity',
		'openrouter',
		'huggingface',
		'scaleway',
	],
};
