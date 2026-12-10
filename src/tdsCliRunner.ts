import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawn } from 'child_process';
import * as iconv from 'iconv-lite';
import * as vscode from 'vscode';

const TOTVS_EXTENSION_ID = 'TOTVS.tds-vscode';

export function findAdvplsExecutable(): string {
    const totvsExt = vscode.extensions.getExtension(TOTVS_EXTENSION_ID);
    if (!totvsExt) {
        throw new Error('Extensão oficial "TOTVS Developer Studio for VSCode" não encontrada.');
    }

    const binDir = path.join(totvsExt.extensionPath, 'node_modules', '@totvs', 'tds-ls', 'bin');
    const exeName = process.platform === 'win32' ? 'advpls.exe' : 'advpls';
    const fullPath = path.join(binDir, exeName);

    if (!fs.existsSync(fullPath)) {
        throw new Error(`Executável advpls não encontrado em: ${fullPath}. Verifique a versão da extensão TOTVS.`);
    }
    return fullPath;
}

/** O advpls espera o .ini em ANSI (Windows-1252). Caracteres fora dessa tabela viram "?". */
export function encodeIniForAdvpls(content: string): Buffer {
    return iconv.encode(content, 'win1252');
}

/**
 * Grava o .ini temporário, executa o advpls em modo -cli e remove o arquivo
 * ao final (sucesso ou falha), pois ele contém a senha do ambiente.
 */
export async function runTdsCli(iniContentUtf8: string, output: vscode.OutputChannel): Promise<void> {
    const advplsPath = findAdvplsExecutable();
    const tempIniPath = path.join(os.tmpdir(), `protheus-rh-${crypto.randomUUID()}.ini`);

    fs.writeFileSync(tempIniPath, encodeIniForAdvpls(iniContentUtf8), { mode: 0o600 });
    output.show(true);
    output.appendLine('[INFO] Executando TDS-CLI (advpls -cli) com script temporário.');

    try {
        await runProcess(advplsPath, ['-cli', tempIniPath], output);
    } finally {
        removeQuietly(tempIniPath);
    }
}

function runProcess(command: string, args: string[], output: vscode.OutputChannel): Promise<void> {
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, { windowsHide: true });

        child.stdout.on('data', chunk => output.append(chunk.toString()));
        child.stderr.on('data', chunk => output.append(`[STDERR] ${chunk.toString()}`));

        child.on('error', err => reject(new Error(`Não foi possível iniciar o advpls: ${err.message}`)));
        child.on('close', code => {
            if (code === 0) {
                resolve();
                return;
            }
            reject(new Error(`TDS-CLI terminou com código ${code}. Verifique o painel Output.`));
        });
    });
}

function removeQuietly(filePath: string): void {
    try {
        fs.unlinkSync(filePath);
    } catch {
        // Arquivo já removido ou inacessível: nada a fazer.
    }
}
