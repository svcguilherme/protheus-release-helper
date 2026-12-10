import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectProtheusSources, parseGitDiffOutput } from '../../out/fileFilter.js';

test('mantém só fontes Protheus e ignora documentação e configuração', () => {
    const stdout = ['src/MATA010.prw', 'docs/README.md', 'src/Teste.TLPP', '.vscode/settings.json'].join('\n');
    assert.deepEqual(selectProtheusSources(stdout), ['src/MATA010.prw', 'src/Teste.TLPP']);
});

test('aceita saída do git com quebras de linha do Windows (CRLF)', () => {
    assert.deepEqual(parseGitDiffOutput('a.prw\r\nb.prx\r\n'), ['a.prw', 'b.prx']);
});

test('ignora linhas em branco da saída do git', () => {
    assert.deepEqual(parseGitDiffOutput('\n\na.prw\n\n'), ['a.prw']);
});

test('saída vazia significa nenhum fonte alterado', () => {
    assert.deepEqual(selectProtheusSources(''), []);
});
