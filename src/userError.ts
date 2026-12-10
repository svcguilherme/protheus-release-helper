/**
 * Erro com uma ação sugerida para o usuário.
 * A extensão mostra um botão (ex.: "Criar configuração") em vez de só um texto de erro.
 */
export type SuggestedAction = 'createConfig' | 'setPassword' | 'openGuide';

export class UserActionError extends Error {
    constructor(message: string, public readonly action: SuggestedAction) {
        super(message);
        this.name = 'UserActionError';
    }
}
