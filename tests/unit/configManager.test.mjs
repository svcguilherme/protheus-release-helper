import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDeployConfig, serializeDeployConfig, loadDeployConfig } from '../../out/configManager.js';
import { UserActionError } from '../../out/userError.js';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

const validEnv = { name: 'Homologação', server: '192.168.0.100', port: 1234, environment: 'HOMOLOG', user: 'admin' };
const validConfig = {
    baseBranch: 'main',
    includesPath: 'C:\\totvs\\protheus\\include',
    patchesOutputPath: 'C:\\totvs\\patches',
    environments: [validEnv],
};

test('aceita uma configuração completa e devolve os mesmos valores', () => {
    const parsed = parseDeployConfig(validConfig);
    assert.equal(parsed.baseBranch, 'main');
    assert.equal(parsed.environments[0].port, 1234);
});

test('usa main como branch base quando o campo não existe', () => {
    const { baseBranch, ...withoutBranch } = validConfig;
    assert.equal(parseDeployConfig(withoutBranch).baseBranch, 'main');
});

test('recusa branch base que começa com hífen (evita opção injetada no git)', () => {
    assert.throws(() => parseDeployConfig({ ...validConfig, baseBranch: '--upload-pack=evil' }), /baseBranch/);
});

test('recusa porta fora da faixa válida', () => {
    const env = { ...validEnv, port: 70000 };
    assert.throws(() => parseDeployConfig({ ...validConfig, environments: [env] }), /port/);
});

test('recusa lista de ambientes vazia', () => {
    assert.throws(() => parseDeployConfig({ ...validConfig, environments: [] }), /pelo menos um ambiente/);
});

test('recusa dois ambientes com o mesmo nome', () => {
    assert.throws(
        () => parseDeployConfig({ ...validConfig, environments: [validEnv, { ...validEnv, server: 'outro' }] }),
        /já existe um ambiente/i
    );
});

test('serializa a configuração como JSON que volta a ser válido', () => {
    const text = serializeDeployConfig(validConfig);
    const roundTrip = parseDeployConfig(JSON.parse(text));
    assert.equal(roundTrip.includesPath, 'C:\\totvs\\protheus\\include');
});

test('serializar uma configuração inválida não gera arquivo', () => {
    assert.throws(() => serializeDeployConfig({ ...validConfig, environments: [] }));
});

test('projeto sem arquivo de configuração pede para criar a configuração', () => {
    const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'prh-cfg-'));
    try {
        assert.throws(
            () => loadDeployConfig(emptyDir),
            error => error instanceof UserActionError && error.action === 'createConfig'
        );
    } finally {
        fs.rmSync(emptyDir, { recursive: true, force: true });
    }
});
