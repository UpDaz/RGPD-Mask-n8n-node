import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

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
			description:
				'Created in your RGPD Mask dashboard, it starts with rgpd_. Save your AI provider keys in the "Clés fournisseur" (provider keys) tab of this key.',
		},
		{
			displayName: 'Service URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://api.rgpd-mask.fr',
			description: 'Keep the default value unless our support team tells you otherwise',
		},
	];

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
