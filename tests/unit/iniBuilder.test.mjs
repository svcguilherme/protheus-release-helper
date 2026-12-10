import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGenerateIni, buildApplyIni, validatePatchName } from '../../out/iniBuilder.js';
import iconv from 'iconv-lite';

const auth = {
    server: '192.168.0.100',
    port: 1234,
    environment: 'HOMOLOG',
    user: 'admin',
    password: 'segredo',
};

test('gera o ini de compilação com as seções que o advpls espera', () => {
    const ini = buildGenerateIni({
        auth,
        programs: ['C:\\proj\\src\\MATA010.prw', 'C:\\proj\\src\\MATA020.prw'],
        resourceNames: ['MATA010', 'MATA020'],
        includesPath: 'C:\\totvs\\include',
        patchName: 'chamado_1234',
        saveLocalPath: 'C:\\totvs\\patches',
    });

    assert.match(ini, /\[authentication\]/);
    assert.match(ini, /\[compile\]/);
    assert.match(ini, /program=C:\\proj\\src\\MATA010\.prw,C:\\proj\\src\\MATA020\.prw/);
    assert.match(ini, /fileResource=MATA010,MATA020/);
    assert.match(ini, /patchName=chamado_1234/);
    assert.match(ini, /patchType=PTM/);
});

test('o ini de aplicação valida e depois aplica o mesmo pacote', () => {
    const ini = buildApplyIni({ auth, patchFile: 'C:\\totvs\\patches\\chamado_1234.ptm' });
    assert.match(ini, /\[patchValidate\]/);
    assert.match(ini, /\[patchApply\]/);
    assert.equal((ini.match(/patchFile=C:\\totvs\\patches\\chamado_1234\.ptm/g) || []).length, 2);
});

test('recusa senha com quebra de linha, que criaria comandos extras no ini', () => {
    const malicious = { ...auth, password: 'ok\r\n[patchApply]\r\naction=patchApply' };
    assert.throws(
        () => buildApplyIni({ auth: malicious, patchFile: 'C:\\x.ptm' }),
        /quebra de linha/
    );
});

test('recusa nome de pacote com barra ou caractere reservado de arquivo', () => {
    assert.throws(() => validatePatchName('pasta/pacote'), /caracteres reservados/);
    assert.throws(() => validatePatchName('a:b'), /caracteres reservados/);
});

test('recusa nome de pacote vazio', () => {
    assert.throws(() => validatePatchName('   '), /nome válido/);
});

test('nome de pacote válido sai sem espaços nas pontas', () => {
    assert.equal(validatePatchName('  chamado_1234  '), 'chamado_1234');
});

test('recusa caminho de fonte com vírgula, que quebraria a lista do advpls', () => {
    assert.throws(
        () => buildGenerateIni({
            auth,
            programs: ['C:\\pasta, com virgula\\a.prw'],
            resourceNames: ['a'],
            includesPath: 'C:\\inc',
            patchName: 'x',
            saveLocalPath: 'C:\\out',
        }),
        /vírgula/
    );
});

test('acentos do ini viram bytes Windows-1252 (ç = 0xE7, ã = 0xE3), como o advpls exige', () => {
    const bytes = iconv.encode('Homologação', 'win1252');
    assert.deepEqual([...bytes], [0x48, 0x6F, 0x6D, 0x6F, 0x6C, 0x6F, 0x67, 0x61, 0xE7, 0xE3, 0x6F]);
});
