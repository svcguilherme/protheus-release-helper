import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import {
    CONFIG_RELATIVE_PATH,
    DeployConfig,
    EnvironmentConfig,
    loadDeployConfig,
    secretKeyFor,
    serializeDeployConfig,
} from './configManager';
import { branchExists, getChangedProtheusFiles } from './gitService';
import { AuthParams, buildApplyIni, buildGenerateIni, validatePatchName } from './iniBuilder';
import { UserActionError, SuggestedAction } from './userError';
import { findAdvplsExecutable, runTdsCli } from './tdsCliRunner';

const OUTPUT_CHANNEL_NAME = 'Protheus Release Helper';
const GUIDE_RELATIVE_PATH = path.join('docs', 'GUIA-DE-USO.md');
const DEFAULT_PORT = 1234;

let outputChannel: vscode.OutputChannel;
let extensionRoot: string;

export function activate(context: vscode.ExtensionContext): void {
    outputChannel = vscode.window.createOutputChannel(OUTPUT_CHANNEL_NAME);
    extensionRoot = context.extensionPath;

    const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    statusBar.text = '$(package) Protheus';
    statusBar.tooltip = 'Protheus Release Helper: abrir o menu';
    statusBar.command = 'protheus-release-helper.menu';
    statusBar.show();

    const register = (id: string, action: (ctx: vscode.ExtensionContext) => Promise<void>) =>
        vscode.commands.registerCommand(`protheus-release-helper.${id}`, () => guarded(() => action(context)));

    context.subscriptions.push(
        outputChannel,
        statusBar,
        register('menu', showMenu),
        register('createConfig', async () => createConfig()),
        register('diagnose', diagnose),
        register('openGuide', async () => openGuide()),
        register('setPassword', setPassword),
        register('generatePtm', generatePtm),
        register('applyPtm', applyPtm)
    );
}

export function deactivate(): void {}

/* ------------------------------------------------------------------ */
/* Erros e mensagens: sempre com uma próxima ação clara para o usuário */
/* ------------------------------------------------------------------ */

async function guarded(action: () => Promise<void>): Promise<void> {
    try {
        await action();
    } catch (err) {
        if (err instanceof UserActionError) {
            await offerAction(err.message, err.action);
            return;
        }
        const message = err instanceof Error ? err.message : String(err);
        const choice = await vscode.window.showErrorMessage(message, 'Ver detalhes', 'Abrir guia');
        if (choice === 'Ver detalhes') {
            outputChannel.show(true);
        } else if (choice === 'Abrir guia') {
            await openGuide();
        }
    }
}

async function offerAction(message: string, action: SuggestedAction): Promise<void> {
    const labels: Record<SuggestedAction, string> = {
        createConfig: 'Criar configuração',
        setPassword: 'Configurar senha',
        openGuide: 'Abrir guia',
    };
    const choice = await vscode.window.showWarningMessage(message, labels[action]);
    if (choice === labels[action]) {
        const commands: Record<SuggestedAction, string> = {
            createConfig: 'protheus-release-helper.createConfig',
            setPassword: 'protheus-release-helper.setPassword',
            openGuide: 'protheus-release-helper.openGuide',
        };
        await vscode.commands.executeCommand(commands[action]);
    }
}

/* ------------------------------------------------------------------ */
/* Menu principal (item "Protheus" na barra de status)                  */
/* ------------------------------------------------------------------ */

async function showMenu(): Promise<void> {
    const pick = await vscode.window.showQuickPick(
        [
            { label: '$(git-commit) Gerar pacote PTM', description: 'Compila os fontes alterados e cria o .ptm', command: 'generatePtm' },
            { label: '$(cloud-upload) Aplicar pacote PTM', description: 'Valida e aplica um .ptm no ambiente escolhido', command: 'applyPtm' },
            { label: '$(gear) Criar ou refazer a configuração', description: 'Assistente guiado de ambientes e pastas', command: 'createConfig' },
            { label: '$(key) Configurar senha de um ambiente', description: 'Guarda a senha no cofre do VS Code', command: 'setPassword' },
            { label: '$(pulse) Diagnóstico', description: 'Verifica configuração, Git, advpls e senhas', command: 'diagnose' },
            { label: '$(book) Guia de uso', description: 'Abre o passo a passo completo', command: 'openGuide' },
        ],
        { placeHolder: 'Protheus Release Helper: o que você quer fazer?', matchOnDescription: true }
    );
    if (pick) {
        await vscode.commands.executeCommand(`protheus-release-helper.${pick.command}`);
    }
}

async function openGuide(): Promise<void> {
    const guide = vscode.Uri.file(path.join(extensionRoot, GUIDE_RELATIVE_PATH));
    await vscode.commands.executeCommand('markdown.showPreview', guide);
}

/* ------------------------------------------------------------------ */
/* Configuração guiada                                                 */
/* ------------------------------------------------------------------ */

async function createConfig(): Promise<void> {
    const root = requireWorkspaceRoot();
    const target = path.join(root, CONFIG_RELATIVE_PATH);

    if (fs.existsSync(target)) {
        const replace = await vscode.window.showWarningMessage(
            `O projeto já tem ${CONFIG_RELATIVE_PATH}. Deseja substituí-lo pelo novo assistente?`,
            { modal: true },
            'Substituir'
        );
        if (replace !== 'Substituir') {
            return;
        }
    }

    const baseBranch = await askText('Branch base para comparar as alterações', 'main', {
        placeHolder: 'Normalmente "main" ou "master"',
        validate: text => (/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(text.trim()) ? undefined : 'Use apenas letras, números, ponto, barra ou hífen.'),
    });
    if (baseBranch === undefined) {
        return;
    }

    const includesPath = await askText('Pasta dos includes do Protheus', 'C:\\totvs\\protheus\\include', {
        placeHolder: 'Pasta com os arquivos .ch e .th do ambiente de build',
    });
    if (includesPath === undefined) {
        return;
    }

    const patchesOutputPath = await askText('Pasta onde os pacotes .ptm serão salvos', path.join(root, 'patches'), {
        placeHolder: 'Pode ser uma pasta nova; ela é criada se não existir',
    });
    if (patchesOutputPath === undefined) {
        return;
    }

    const environments: EnvironmentConfig[] = [];
    let addAnother = true;
    while (addAnother) {
        const env = await askEnvironment(environments);
        if (!env) {
            return;
        }
        environments.push(env);

        const next = await vscode.window.showQuickPick(
            [
                { label: 'Não, terminar', value: false },
                { label: 'Sim, adicionar outro ambiente', value: true },
            ],
            { placeHolder: `Ambiente "${env.name}" incluído. Deseja adicionar outro?`, ignoreFocusOut: true }
        );
        addAnother = next?.value === true;
    }

    const config: DeployConfig = { baseBranch: baseBranch.trim(), includesPath: includesPath.trim(), patchesOutputPath: patchesOutputPath.trim(), environments };
    const content = serializeDeployConfig(config);

    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content, 'utf-8');

    const document = await vscode.workspace.openTextDocument(target);
    await vscode.window.showTextDocument(document, { preview: false });

    const next = await vscode.window.showInformationMessage(
        `Configuração salva em ${CONFIG_RELATIVE_PATH}. Falta só guardar a senha de cada ambiente.`,
        'Configurar senha agora',
        'Depois'
    );
    if (next === 'Configurar senha agora') {
        await vscode.commands.executeCommand('protheus-release-helper.setPassword');
    }
}

async function askEnvironment(existing: EnvironmentConfig[]): Promise<EnvironmentConfig | undefined> {
    const name = await askText('Nome do ambiente', existing.length === 0 ? 'Homologação' : '', {
        placeHolder: 'Como aparece na lista de escolha, ex.: Homologação ou Produção',
        validate: text => {
            if (text.trim().length === 0) {
                return 'Informe um nome.';
            }
            return existing.some(env => env.name === text.trim()) ? 'Já existe um ambiente com esse nome.' : undefined;
        },
    });
    if (name === undefined) {
        return undefined;
    }

    const server = await askText('Endereço do AppServer', '', {
        placeHolder: 'IP ou nome do servidor, ex.: 192.168.0.100',
        validate: text => (text.trim().length === 0 ? 'Informe o endereço do servidor.' : undefined),
    });
    if (server === undefined) {
        return undefined;
    }

    const portText = await askText('Porta do AppServer', String(DEFAULT_PORT), {
        validate: text => {
            const port = Number(text);
            return /^\d+$/.test(text.trim()) && port >= 1 && port <= 65535 ? undefined : 'Use um número entre 1 e 65535.';
        },
    });
    if (portText === undefined) {
        return undefined;
    }

    const environment = await askText('Ambiente do Protheus (nome no SmartClient)', 'HOMOLOG', {
        placeHolder: 'Nome do ambiente configurado no AppServer',
        validate: text => (text.trim().length === 0 ? 'Informe o ambiente.' : undefined),
    });
    if (environment === undefined) {
        return undefined;
    }

    const user = await askText('Usuário do Protheus', 'admin', {
        placeHolder: 'A senha não é pedida aqui: ela é guardada depois, com segurança',
        validate: text => (text.trim().length === 0 ? 'Informe o usuário.' : undefined),
    });
    if (user === undefined) {
        return undefined;
    }

    return {
        name: name.trim(),
        server: server.trim(),
        port: Number(portText),
        environment: environment.trim(),
        user: user.trim(),
    };
}

interface TextOptions {
    placeHolder?: string;
    validate?: (text: string) => string | undefined;
}

function askText(prompt: string, value: string, options: TextOptions = {}): Thenable<string | undefined> {
    return vscode.window.showInputBox({
        prompt,
        value,
        placeHolder: options.placeHolder,
        ignoreFocusOut: true,
        validateInput: options.validate,
    });
}

/* ------------------------------------------------------------------ */
/* Diagnóstico: mostra o que está certo e o que falta, sem expor senhas */
/* ------------------------------------------------------------------ */

async function diagnose(context: vscode.ExtensionContext): Promise<void> {
    outputChannel.clear();
    outputChannel.show(true);
    outputChannel.appendLine('Diagnóstico do Protheus Release Helper');
    outputChannel.appendLine('');

    let problems = 0;
    const report = (ok: boolean, text: string) => {
        outputChannel.appendLine(`${ok ? '[OK]   ' : '[FALTA]'} ${text}`);
        if (!ok) {
            problems++;
        }
    };

    const root = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
    if (!root) {
        report(false, 'Nenhuma pasta de projeto aberta no VS Code.');
        return finishDiagnosis(problems);
    }
    report(true, `Pasta do projeto: ${root}`);

    let config: DeployConfig | undefined;
    try {
        config = loadDeployConfig(root);
        report(true, `Configuração ${CONFIG_RELATIVE_PATH} válida (${config.environments.length} ambiente(s)).`);
    } catch (err) {
        report(false, err instanceof Error ? err.message : String(err));
    }

    try {
        findAdvplsExecutable();
        report(true, 'Ferramenta advpls encontrada (extensão TOTVS).');
    } catch (err) {
        report(false, err instanceof Error ? err.message : String(err));
    }

    if (config) {
        const branchOk = await branchExists(root, config.baseBranch);
        report(branchOk, branchOk
            ? `Branch base "${config.baseBranch}" encontrada no Git.`
            : `Branch base "${config.baseBranch}" não encontrada. Confira o campo baseBranch ou se a pasta é um repositório Git.`);

        for (const env of config.environments) {
            const saved = (await context.secrets.get(secretKeyFor(env))) !== undefined;
            report(saved, saved
                ? `Senha guardada para o ambiente "${env.name}".`
                : `Senha ainda não guardada para "${env.name}" (use "Configurar senha").`);
        }
    }

    finishDiagnosis(problems);
}

async function finishDiagnosis(problems: number): Promise<void> {
    outputChannel.appendLine('');
    if (problems === 0) {
        outputChannel.appendLine('Tudo certo. Você já pode gerar ou aplicar pacotes.');
        await vscode.window.showInformationMessage('Diagnóstico concluído: tudo certo.');
        return;
    }
    outputChannel.appendLine(`${problems} ponto(s) para resolver. Os itens marcados como FALTA dizem o que fazer.`);
    await vscode.window.showWarningMessage(`Diagnóstico: ${problems} ponto(s) para resolver. Veja o painel Output.`);
}

/* ------------------------------------------------------------------ */
/* Senhas                                                              */
/* ------------------------------------------------------------------ */

async function setPassword(context: vscode.ExtensionContext): Promise<void> {
    const root = requireWorkspaceRoot();
    const config = loadDeployConfig(root);

    const env = await pickEnvironment(config, 'Escolha o ambiente para guardar a senha');
    if (!env) {
        return;
    }

    const password = await vscode.window.showInputBox({
        prompt: `Senha do usuário "${env.user}" no ambiente ${env.name}`,
        password: true,
        ignoreFocusOut: true,
        validateInput: text => (text.length === 0 ? 'A senha não pode ficar vazia.' : undefined),
    });
    if (password === undefined) {
        return;
    }

    await context.secrets.store(secretKeyFor(env), password);
    vscode.window.showInformationMessage(`Senha guardada com segurança para ${env.name}. Ela não fica no arquivo do projeto.`);
}

/* ------------------------------------------------------------------ */
/* Gerar e aplicar pacotes                                             */
/* ------------------------------------------------------------------ */

async function generatePtm(context: vscode.ExtensionContext): Promise<void> {
    const root = requireWorkspaceRoot();
    const config = loadDeployConfig(root);

    const env = await pickEnvironment(config, 'Escolha o ambiente de build para compilar e gerar o PTM');
    if (!env) {
        return;
    }
    const password = await requirePassword(context, env);

    const changedFiles = await getChangedProtheusFiles(root, config.baseBranch);
    if (changedFiles.length === 0) {
        vscode.window.showInformationMessage(`Nenhum fonte Protheus alterado em relação à branch "${config.baseBranch}". Nada para gerar.`);
        return;
    }

    const picks = await vscode.window.showQuickPick(
        changedFiles.map(file => ({
            label: path.basename(file),
            description: path.relative(root, file),
            fullPath: file,
            picked: true,
        })),
        {
            canPickMany: true,
            placeHolder: 'Marque os fontes que entram no pacote (todos já vêm marcados)',
            ignoreFocusOut: true,
        }
    );
    if (!picks || picks.length === 0) {
        return;
    }

    const patchNameInput = await vscode.window.showInputBox({
        prompt: 'Nome do pacote (ex.: chamado_1234_ajuste_fiscal)',
        ignoreFocusOut: true,
        validateInput: text => {
            try {
                validatePatchName(text);
                return undefined;
            } catch (err) {
                return err instanceof Error ? err.message : 'Nome inválido.';
            }
        },
    });
    if (!patchNameInput) {
        return;
    }
    const patchName = validatePatchName(patchNameInput);

    const script = buildGenerateIni({
        auth: toAuth(env, password),
        programs: picks.map(pick => pick.fullPath),
        resourceNames: picks.map(pick => path.parse(pick.label).name),
        includesPath: config.includesPath,
        patchName,
        saveLocalPath: config.patchesOutputPath,
    });

    await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: `Gerando ${patchName}.ptm...`, cancellable: false },
        () => runTdsCli(script, outputChannel)
    );

    const folder = vscode.Uri.file(config.patchesOutputPath);
    const choice = await vscode.window.showInformationMessage(
        `Pacote ${patchName}.ptm gerado. Ele está em ${config.patchesOutputPath}.`,
        'Abrir pasta'
    );
    if (choice === 'Abrir pasta') {
        await vscode.commands.executeCommand('revealFileInOS', folder);
    }
}

async function applyPtm(context: vscode.ExtensionContext): Promise<void> {
    const root = requireWorkspaceRoot();
    const config = loadDeployConfig(root);

    const ptmUris = await vscode.window.showOpenDialog({
        defaultUri: vscode.Uri.file(config.patchesOutputPath),
        filters: { 'Pacote Protheus': ['ptm'] },
        canSelectMany: false,
        openLabel: 'Escolher pacote',
    });
    if (!ptmUris || ptmUris.length === 0) {
        return;
    }
    const patchFile = ptmUris[0].fsPath;

    const env = await pickEnvironment(config, 'Escolha o ambiente de DESTINO para aplicar o pacote');
    if (!env) {
        return;
    }
    const password = await requirePassword(context, env);

    const confirm = await vscode.window.showWarningMessage(
        `Aplicar ${path.basename(patchFile)} no ambiente ${env.name}? Essa ação altera o ambiente.`,
        { modal: true },
        'Sim, aplicar'
    );
    if (confirm !== 'Sim, aplicar') {
        return;
    }

    const script = buildApplyIni({ auth: toAuth(env, password), patchFile });

    await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: `Aplicando pacote em ${env.name}...`, cancellable: false },
        () => runTdsCli(script, outputChannel)
    );

    vscode.window.showInformationMessage(`Pacote aplicado em ${env.name}. Confira o resultado no painel Output.`);
}

/* ------------------------------------------------------------------ */
/* Auxiliares                                                          */
/* ------------------------------------------------------------------ */

function requireWorkspaceRoot(): string {
    const root = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
    if (!root) {
        throw new UserActionError('Abra a pasta do projeto Protheus no VS Code para continuar.', 'openGuide');
    }
    return root;
}

async function pickEnvironment(config: DeployConfig, placeHolder: string): Promise<EnvironmentConfig | undefined> {
    const pick = await vscode.window.showQuickPick(
        config.environments.map(env => ({
            label: env.name,
            description: `${env.server}:${env.port} (${env.environment})`,
            env,
        })),
        { placeHolder, ignoreFocusOut: true }
    );
    return pick?.env;
}

async function requirePassword(context: vscode.ExtensionContext, env: EnvironmentConfig): Promise<string> {
    const password = await context.secrets.get(secretKeyFor(env));
    if (!password) {
        throw new UserActionError(`A senha do ambiente ${env.name} ainda não foi guardada.`, 'setPassword');
    }
    return password;
}

function toAuth(env: EnvironmentConfig, password: string): AuthParams {
    return {
        server: env.server,
        port: env.port,
        environment: env.environment,
        user: env.user,
        password,
    };
}
