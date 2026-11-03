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
	description: `Facultatif, seulement si vous utilisez ${provider.name}. Votre clé habituelle, transmise au fournisseur à chaque requête, jamais conservée par RGPD Mask.`,
	...(provider.main ? {} : { displayOptions: { show: { otherProviders: [true] } } }),
}));

export class RgpdMaskApi implements ICredentialType {
	name = 'rgpdMaskApi';

	displayName = 'RGPD Mask API';

	icon: Icon = { light: 'file:../icons/rgpd-mask.svg', dark: 'file:../icons/rgpd-mask.dark.svg' };

	documentationUrl = 'https://rgpd-mask.fr/documentation/n8n';

	properties: INodeProperties[] = [
		{
			displayName: 'RGPD Mask Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			placeholder: 'rgpd_...',
			description: 'Créée dans votre tableau de bord RGPD Mask, elle commence par rgpd_',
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
			description: 'Laissez la valeur par défaut, sauf indication de notre support',
		},
	];

	// La clé RGPD Mask part sur chaque requête ; la clé du fournisseur est ajoutée par le nœud.
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'X-RGPD-Key': '={{$credentials.apiKey}}',
			},
		},
	};

	// Vérifie la clé RGPD Mask sans rien envoyer au fournisseur d'IA.
	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl}}',
			url: '/v1/key',
			method: 'GET',
		},
	};
}
