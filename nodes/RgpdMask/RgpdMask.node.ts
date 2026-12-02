import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeProperties,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';
import { models, providers } from './providers';

const listedProviders = Object.keys(models);

const listedModel = (provider: string, defaultModel: string): INodeProperties => ({
	displayName: 'Model',
	name: 'model',
	type: 'options',
	required: true,
	options: models[provider],
	default: defaultModel,
	description:
		'All current text models of the provider. For a dated or newer version, switch to Expression and enter its ID.',
	displayOptions: { show: { provider: [provider] } },
});

const modelFields: INodeProperties[] = [
	listedModel('openai', 'gpt-6-luna'),
	listedModel('anthropic', 'claude-sonnet-5-5'),
	listedModel('mistral', 'mistral-small-latest'),
	listedModel('gemini', 'gemini-3.6-flash'),
	{
		displayName: 'Model',
		name: 'model',
		type: 'string',
		required: true,
		default: '',
		description: "The model ID, as listed in the provider's documentation",
		displayOptions: {
			show: {
				provider: providers.map((p) => p.value).filter((p) => !listedProviders.includes(p)),
			},
		},
	},
];

export class RgpdMask implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'RGPD Mask',
		name: 'rgpdMask',
		icon: { light: 'file:../../icons/rgpd-mask.svg', dark: 'file:../../icons/rgpd-mask.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["provider"] + ": " + $parameter["model"]}}',
		description:
			'Send a message to OpenAI, Anthropic, Mistral, Gemini or another AI provider with its personal data masked, then restore that data in the response',
		defaults: { name: 'RGPD Mask' },
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [{ name: 'rgpdMaskApi', required: true }],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Generate a Response',
						value: 'generateResponse',
						action: 'Generate a response',
						description: 'Send a message to the AI model and return its response',
					},
				],
				default: 'generateResponse',
			},
			{
				displayName: 'AI Provider',
				name: 'provider',
				type: 'options',
				options: providers.map(({ name, value }) => ({ name, value })),
				default: 'openai',
				description:
					'The AI provider to call. Its API key must be set in the credential.',
			},
			...modelFields,
			{
				displayName: 'System Prompt',
				name: 'system',
				type: 'string',
				typeOptions: { rows: 4 },
				default: '',
				description:
					"The general instructions given to the model: its role, tone and expected format",
			},
			{
				displayName: 'Message',
				name: 'message',
				type: 'string',
				typeOptions: { rows: 6 },
				required: true,
				default: '',
				description:
					'The text sent to the model. Its personal data is masked before sending, then restored in the response.',
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Max Tokens',
						name: 'maxTokens',
						type: 'number',
						typeOptions: { minValue: 1 },
						default: 1024,
						description:
							'Maximum length of the response, in tokens (about ¾ of a word). Reasoning models also count their reasoning, so allow plenty.',
					},
					{
						displayName: 'Temperature',
						name: 'temperature',
						type: 'number',
						typeOptions: { minValue: 0, maxValue: 2, numberPrecision: 1 },
						default: 1,
						description:
							'From 0 (consistent answers, best for classifying or extracting) to 1 or more (more varied answers)',
					},
				],
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const credentials = await this.getCredentials('rgpdMaskApi');
		const baseUrl = String(credentials.baseUrl || 'https://api.rgpd-mask.fr').replace(/\/+$/, '');
		const returnData: INodeExecutionData[] = [];

		for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
			try {
				const provider = this.getNodeParameter('provider', itemIndex) as string;
				const model = this.getNodeParameter('model', itemIndex) as string;
				const system = this.getNodeParameter('system', itemIndex, '') as string;
				const message = this.getNodeParameter('message', itemIndex) as string;
				const options = this.getNodeParameter('options', itemIndex, {}) as {
					maxTokens?: number;
					temperature?: number;
				};

				const providerKey = credentials[`${provider}Key`] as string | undefined;
				if (!providerKey) {
					const label = providers.find((p) => p.value === provider)?.name ?? provider;
					throw new NodeOperationError(
						this.getNode(),
						`Add the ${label} API key to the RGPD Mask credential`,
						{ itemIndex },
					);
				}

				const request: IHttpRequestOptions =
					provider === 'anthropic'
						? {
								method: 'POST',
								url: `${baseUrl}/anthropic/v1/messages`,
								headers: { 'x-api-key': providerKey, 'anthropic-version': '2023-06-01' },
								body: {
									model,
									max_tokens: options.maxTokens ?? 1024,
									temperature: options.temperature,
									system: system || undefined,
									messages: [{ role: 'user', content: message }],
								},
								json: true,
							}
						: {
								method: 'POST',
								url: `${baseUrl}/${provider}/v1/chat/completions`,
								headers: { Authorization: `Bearer ${providerKey}` },
								body: {
									model,
									temperature: options.temperature,
									// OpenAI rejects max_tokens on its reasoning models; the others only know max_tokens.
									[provider === 'openai' ? 'max_completion_tokens' : 'max_tokens']:
										options.maxTokens,
									messages: [
										...(system ? [{ role: 'system', content: system }] : []),
										{ role: 'user', content: message },
									],
								},
								json: true,
							};

				const body = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					'rgpdMaskApi',
					request,
				)) as IDataObject;

				returnData.push({ json: toResult(provider, body), pairedItem: { item: itemIndex } });
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({ json: { error: error.message }, pairedItem: { item: itemIndex } });
					continue;
				}
				if (error instanceof NodeOperationError) {
					throw new NodeOperationError(this.getNode(), error, { itemIndex });
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex });
			}
		}

		return [returnData];
	}
}

// Same output whatever the provider's format.
function toResult(provider: string, body: IDataObject): IDataObject {
	if (provider === 'anthropic') {
		const content = (body.content ?? []) as Array<{ type: string; text?: string }>;
		const usage = (body.usage ?? {}) as IDataObject;
		return {
			text: content
				.filter((block) => block.type === 'text')
				.map((block) => block.text)
				.join(''),
			model: body.model,
			inputTokens: usage.input_tokens,
			outputTokens: usage.output_tokens,
			stopReason: body.stop_reason,
		};
	}
	const choice = ((body.choices ?? []) as IDataObject[])[0] ?? {};
	const usage = (body.usage ?? {}) as IDataObject;
	return {
		text: (choice.message as IDataObject | undefined)?.content,
		model: body.model,
		inputTokens: usage.prompt_tokens,
		outputTokens: usage.completion_tokens,
		stopReason: choice.finish_reason,
	};
}
