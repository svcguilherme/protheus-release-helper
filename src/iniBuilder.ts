/**
 * Monta os scripts .ini que o advpls (TDS-CLI) lê.
 * Funções puras: não dependem da API do VS Code, para poderem ser testadas.
 */

export interface AuthParams {
    server: string;
    port: number;
    environment: string;
    user: string;
    password: string;
}

export interface GenerateIniParams {
    auth: AuthParams;
    programs: string[];
    resourceNames: string[];
    includesPath: string;
    patchName: string;
    saveLocalPath: string;
}

export interface ApplyIniParams {
    auth: AuthParams;
    patchFile: string;
}

const LINE_BREAK = /[\r\n]/;
const INVALID_FILE_NAME_CHARS = /[\\/:*?"<>|]/;
const LINE_SEPARATOR = '\r\n';

export function buildGenerateIni(params: GenerateIniParams): string {
    if (params.programs.length === 0) {
        throw new Error('Nenhum fonte informado para compilação.');
    }
    const patchName = validatePatchName(params.patchName);

    return joinLines([
        'showConsoleOutput=true',
        ...authLines(params.auth),
        '[compile]',
        'action=compile',
        `program=${joinList('program', params.programs)}`,
        'recompile=T',
        `includes=${singleLine('includes', params.includesPath)}`,
        '[patchGen]',
        'action=patchGen',
        `fileResource=${joinList('fileResource', params.resourceNames)}`,
        'patchType=PTM',
        `patchName=${patchName}`,
        `saveLocal=${singleLine('saveLocal', params.saveLocalPath)}`,
    ]);
}

export function buildApplyIni(params: ApplyIniParams): string {
    const patchFile = singleLine('patchFile', params.patchFile);

    return joinLines([
        'showConsoleOutput=true',
        ...authLines(params.auth),
        '[patchValidate]',
        'action=patchValidate',
        `patchFile=${patchFile}`,
        'localPatch=True',
        '[patchApply]',
        'action=patchApply',
        `patchFile=${patchFile}`,
        'localPatch=True',
        'applyOldProgram=False',
    ]);
}

export function validatePatchName(name: string): string {
    const trimmed = name.trim();
    if (trimmed.length === 0) {
        throw new Error('Informe um nome válido para o pacote.');
    }
    if (LINE_BREAK.test(trimmed) || INVALID_FILE_NAME_CHARS.test(trimmed)) {
        throw new Error('O nome do pacote não pode conter barras, dois-pontos, aspas ou caracteres reservados de arquivo.');
    }
    return trimmed;
}

function authLines(auth: AuthParams): string[] {
    return [
        '[authentication]',
        'action=authentication',
        `server=${singleLine('server', auth.server)}`,
        `port=${auth.port}`,
        'secure=0',
        'build=AUTO',
        `environment=${singleLine('environment', auth.environment)}`,
        `user=${singleLine('user', auth.user)}`,
        `psw=${singleLine('password', auth.password)}`,
    ];
}

function singleLine(field: string, value: string): string {
    if (value.length === 0) {
        throw new Error(`O campo "${field}" não pode ser vazio.`);
    }
    if (LINE_BREAK.test(value)) {
        throw new Error(`O campo "${field}" não pode conter quebra de linha.`);
    }
    return value;
}

function joinList(field: string, items: string[]): string {
    items.forEach(item => {
        singleLine(field, item);
        if (item.includes(',')) {
            throw new Error(`Caminho com vírgula não é suportado no campo "${field}": ${item}`);
        }
    });
    return items.join(',');
}

function joinLines(lines: string[]): string {
    return lines.join(LINE_SEPARATOR) + LINE_SEPARATOR;
}
