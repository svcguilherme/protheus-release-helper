import * as fs from 'fs';
import * as path from 'path';
import { UserActionError } from './userError';

export const CONFIG_RELATIVE_PATH = path.join('.vscode', 'protheus-deploy.json');

const DEFAULT_BASE_BRANCH = 'main';
const BRANCH_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;

export interface EnvironmentConfig {
    name: string;
    server: string;
    port: number;
    environment: string;
    user: string;
}

export interface DeployConfig {
    baseBranch: string;
    includesPath: string;
    patchesOutputPath: string;
    environments: EnvironmentConfig[];
}

export function secretKeyFor(environment: EnvironmentConfig): string {
    return `protheus.pwd.${environment.name}`;
}

export function loadDeployConfig(workspaceRoot: string): DeployConfig {
    const configPath = path.join(workspaceRoot, CONFIG_RELATIVE_PATH);
    if (!fs.existsSync(configPath)) {
        throw new UserActionError(
            `Este projeto ainda não tem a configuração do Protheus (${CONFIG_RELATIVE_PATH}).`,
            'createConfig'
        );
    }

    let raw: unknown;
    try {
        raw = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    } catch (err) {
        const detail = err instanceof Error ? err.message : String(err);
        throw new Error(`O arquivo ${CONFIG_RELATIVE_PATH} não é um JSON válido: ${detail}`);
    }
    return parseDeployConfig(raw);
}

/** Valida a configuração e devolve o texto JSON pronto para gravar no projeto. */
export function serializeDeployConfig(config: DeployConfig): string {
    const valid = parseDeployConfig(config);
    return JSON.stringify(valid, null, 2) + '\n';
}

export function parseDeployConfig(raw: unknown): DeployConfig {
    if (!isRecord(raw)) {
        throw new Error('O arquivo de configuração deve conter um objeto JSON.');
    }

    const baseBranch = raw.baseBranch ?? DEFAULT_BASE_BRANCH;
    if (typeof baseBranch !== 'string' || !BRANCH_PATTERN.test(baseBranch)) {
        throw new Error('"baseBranch" deve ser um nome de branch válido (ex.: main).');
    }

    return {
        baseBranch,
        includesPath: requireString(raw, 'includesPath'),
        patchesOutputPath: requireString(raw, 'patchesOutputPath'),
        environments: parseEnvironments(raw.environments),
    };
}

function parseEnvironments(raw: unknown): EnvironmentConfig[] {
    if (!Array.isArray(raw) || raw.length === 0) {
        throw new Error('"environments" deve ser uma lista com pelo menos um ambiente.');
    }

    const environments = raw.map((item, index) => parseEnvironment(item, index));

    const names = new Set<string>();
    for (const env of environments) {
        if (names.has(env.name)) {
            throw new Error(`Já existe um ambiente chamado "${env.name}". Use nomes diferentes.`);
        }
        names.add(env.name);
    }
    return environments;
}

function parseEnvironment(raw: unknown, index: number): EnvironmentConfig {
    const where = `environments[${index}]`;
    if (!isRecord(raw)) {
        throw new Error(`${where} deve ser um objeto.`);
    }

    const port = raw.port;
    if (typeof port !== 'number' || !Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error(`${where}.port deve ser um número inteiro entre 1 e 65535.`);
    }

    return {
        name: requireString(raw, 'name', where),
        server: requireString(raw, 'server', where),
        port,
        environment: requireString(raw, 'environment', where),
        user: requireString(raw, 'user', where),
    };
}

function requireString(source: Record<string, unknown>, key: string, where?: string): string {
    const value = source[key];
    if (typeof value !== 'string' || value.trim().length === 0) {
        const location = where ? `${where}.${key}` : key;
        throw new Error(`"${location}" é obrigatório e não pode ficar vazio.`);
    }
    return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
