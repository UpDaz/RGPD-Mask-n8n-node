import { supplyModel } from '@n8n/ai-node-sdk';
import type {
	ILoadOptionsFunctions,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
	ISupplyDataFunctions,
	JsonObject,
	SupplyData,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes } from 'n8n-workflow';
import { optionSupport, providers } from '../providers';

type Option = keyof typeof optionSupport;

type Options = {
	maxTokens?: number;
	temperature?: number;
	topP?: number;
	frequencyPenalty?: number;
	presencePenalty?: number;
	reasoningEffort?: 'low' | 'medium' | 'high';
	responseFormat?: 'text' | 'json_object';
	timeout?: number;
	maxRetries?: number;
};

const DEFAULT_BASE_URL = 'https://api.rgpd-mask.fr';

const onlyFor = (option: Option) => ({ show: { '/provider': optionSupport[option] } });

async function baseUrl(context: ILoadOptionsFunctions | ISupplyDataFunctions): Promise<string> {
	const credentials = await context.getCredentials('rgpdMaskApi');
	return String(credentials.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');
}

export class RgpdMaskChatModel implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'RGPD Mask Chat Model',
		name: 'rgpdMaskChatModel',
		icon: { light: 'file:../../icons/rgpd-mask.svg', dark: 'file:../../icons/rgpd-mask.dark.svg' },
		group: ['transform'],
		version: [1],
		subtitle: '={{$parameter["provider"] + ": " + $parameter["model"]}}',
		description:
			'Chat model that masks the personal data in your prompts before they reach the AI provider, then restores it in the response',
		defaults: { name: 'RGPD Mask Chat Model' },
		codex: {
			categories: ['AI'],
			subcategories: {
				AI: ['Language Models', 'Root Nodes'],
				'Language Models': ['Chat Models (Recommended)'],
			},
			resources: {
				primaryDocumentation: [{ url: 'https://github.com/UpDaz/RGPD-Mask-n8n-node#readme' }],
			},
		},
		inputs: [],
		outputs: [NodeConnectionTypes.AiLanguageModel],
		outputNames: ['Model'],
		credentials: [{ name: 'rgpdMaskApi', required: true }],
		properties: [
			{
				displayName: 'AI Provider',
				name: 'provider',
				type: 'options',
				options: providers,
				required: true,
				default: 'openai',
				description:
					'Its API key must be saved in the "Clés fournisseur" (provider keys) tab of your RGPD Mask key, in the RGPD Mask dashboard',
			},
			{
				displayName: 'Model Name or ID',
				name: 'model',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getModels', loadOptionsDependsOn: ['provider'] },
				required: true,
				default: '',
				description:
					'The chat models your provider key gives access to. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Frequency Penalty',
						name: 'frequencyPenalty',
						type: 'number',
						typeOptions: { minValue: -2, maxValue: 2, numberPrecision: 1 },
						default: 0,
						description: 'Positive values make the model less likely to repeat the same words',
						displayOptions: onlyFor('frequencyPenalty'),
					},
					{
						displayName: 'Max Retries',
						name: 'maxRetries',
						type: 'number',
						typeOptions: { minValue: 0 },
						default: 2,
						description: 'Number of times n8n retries a failed request',
					},
					{
						displayName: 'Maximum Number of Tokens',
						name: 'maxTokens',
						type: 'number',
						typeOptions: { minValue: 1 },
						default: 1024,
						description:
							'Maximum length of the response, in tokens (about ¾ of a word). Reasoning models also count their reasoning, so allow plenty.',
					},
					{
						displayName: 'Presence Penalty',
						name: 'presencePenalty',
						type: 'number',
						typeOptions: { minValue: -2, maxValue: 2, numberPrecision: 1 },
						default: 0,
						description: 'Positive values make the model more likely to talk about new topics',
						displayOptions: onlyFor('presencePenalty'),
					},
					{
						displayName: 'Reasoning Effort',
						name: 'reasoningEffort',
						type: 'options',
						options: [
							{ name: 'Low', value: 'low' },
							{ name: 'Medium', value: 'medium' },
							{ name: 'High', value: 'high' },
						],
						default: 'medium',
						description:
							'How much the model thinks before answering. Only for reasoning models; the accepted values depend on the model.',
						displayOptions: onlyFor('reasoningEffort'),
					},
					{
						displayName: 'Response Format',
						name: 'responseFormat',
						type: 'options',
						options: [
							{ name: 'Text', value: 'text', description: 'Regular text response' },
							{
								name: 'JSON',
								value: 'json_object',
								description:
									'The response is a valid JSON object. Ask for JSON in your prompt too.',
							},
						],
						default: 'text',
						displayOptions: onlyFor('responseFormat'),
					},
					{
						displayName: 'Sampling Temperature',
						name: 'temperature',
						type: 'number',
						typeOptions: { minValue: 0, maxValue: 2, numberPrecision: 1 },
						default: 0.7,
						description:
							'From 0 (consistent answers, best for classifying or extracting) to 1 or more (more varied answers)',
						displayOptions: onlyFor('temperature'),
					},
					{
						displayName: 'Timeout',
						name: 'timeout',
						type: 'number',
						typeOptions: { minValue: 1 },
						default: 60000,
						description: 'Maximum time to wait for the response, in milliseconds',
					},
					{
						displayName: 'Top P',
						name: 'topP',
						type: 'number',
						typeOptions: { minValue: 0, maxValue: 1, numberPrecision: 1 },
						default: 1,
						description:
							'Only the most likely words whose probabilities add up to this value are considered. Change it or the temperature, not both.',
						displayOptions: onlyFor('topP'),
					},
				],
			},
		],
	};

	methods = {
		loadOptions: {
			async getModels(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const provider = this.getCurrentNodeParameter('provider') as string;
				try {
					const response = (await this.helpers.httpRequestWithAuthentication.call(
						this,
						'rgpdMaskApi',
						{
							method: 'GET',
							url: `${await baseUrl(this)}/${provider}/v1/models`,
							json: true,
						},
					)) as { data: Array<{ id: string }> };
					return response.data.map(({ id }) => ({ name: id, value: id }));
				} catch (error) {
					throw new NodeApiError(this.getNode(), error as JsonObject);
				}
			},
		},
	};

	async supplyData(this: ISupplyDataFunctions, itemIndex: number): Promise<SupplyData> {
		const credentials = await this.getCredentials('rgpdMaskApi');
		const rgpdKey = credentials.apiKey as string;
		const provider = this.getNodeParameter('provider', itemIndex) as string;
		const model = this.getNodeParameter('model', itemIndex) as string;
		const options = this.getNodeParameter('options', itemIndex, {}) as Options;
		// A value set before switching provider stays in the parameters: it is not sent where unsupported.
		const supported = <T>(option: Option, value: T): T | undefined =>
			optionSupport[option].includes(provider) ? value : undefined;
		const reasoningEffort = supported('reasoningEffort', options.reasoningEffort);
		const responseFormat = supported('responseFormat', options.responseFormat);

		return supplyModel(this, {
			type: 'openai',
			baseUrl: `${await baseUrl(this)}/${provider}/v1`,
			// The RGPD Mask key alone: RGPD Mask uses the provider key saved for it.
			apiKey: rgpdKey,
			defaultHeaders: { 'X-RGPD-Key': rgpdKey },
			model,
			temperature: supported('temperature', options.temperature),
			topP: supported('topP', options.topP),
			frequencyPenalty: supported('frequencyPenalty', options.frequencyPenalty),
			presencePenalty: supported('presencePenalty', options.presencePenalty),
			maxTokens: provider === 'openai' ? undefined : options.maxTokens,
			// Sent as is: LangChain renames max_completion_tokens and drops reasoning_effort for the
			// models it does not know as reasoning models. OpenAI rejects max_tokens on those.
			additionalParams: {
				...(provider === 'openai' && options.maxTokens
					? { max_completion_tokens: options.maxTokens }
					: {}),
				...(reasoningEffort ? { reasoning_effort: reasoningEffort } : {}),
				...(responseFormat ? { response_format: { type: responseFormat } } : {}),
			},
			timeout: options.timeout,
			maxRetries: options.maxRetries,
		});
	}
}
