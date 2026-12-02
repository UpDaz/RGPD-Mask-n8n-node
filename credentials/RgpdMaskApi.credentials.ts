import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';
import { providers } from '../nodes/RgpdMask/providers';

const providerKeys: INodeProperties[] = providers.map((provider) => ({
	displayName: `${provider.name} API Key`,
	name: `${provider.value}Key`,
	type: 'string',
	typeOptions: { password: true },
	default: '',
	description: `Only needed if you use ${provider.name}. Your usual key, passed on to the provider with each request and never stored by RGPD Mask.`,
	...(provider.main ? {} : { displayOptions: { show: { otherProviders: [true] } } }),
}));

export class RgpdMaskApi implements ICredentialType {
	name = 'rgpdMaskApi';

	displayName = 'RGPD Mask API';

	icon: Icon = { light: 'file:../icons/rgpd-mask.svg', dark: 'file:../icons/rgpd-mask.dark.svg' };

	documentationUrl = 'https://github.com/UpDaz/RGPD-Mask-n8n-node#readme';

	properties: INodeProperties[] = [
		{
			displayName: 'RGPD Mask Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			placeholder: 'rgpd_...',
			description: 'Created in your RGPD Mask dashboard, it starts with rgpd_',
		},
		...providerKeys.filter((key) => !key.displayOptions),
		{
			displayName: 'Other Providers',
			name: 'otherProviders',
			type: 'boolean',
			default: false,
			description:
				'Whether to show the API keys of less common providers (DeepSeek, Groq, OpenRouter…)',
		},
		...providerKeys.filter((key) => key.displayOptions),
		{
			displayName: 'Service URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://api.rgpd-mask.fr',
			description: 'Keep the default value unless our support team tells you otherwise',
		},
	];

	// The RGPD Mask key is sent with each request; the node adds the provider key.
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'X-RGPD-Key': '={{$credentials.apiKey}}',
			},
		},
	};

	// Checks the RGPD Mask key without sending anything to the AI provider.
	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl}}',
			url: '/v1/key',
			method: 'GET',
		},
	};
}
