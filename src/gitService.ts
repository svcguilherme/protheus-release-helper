import { execFile } from 'child_process';
import * as path from 'path';
import { selectProtheusSources } from './fileFilter';

/**
 * Lista os fontes Protheus alterados em relação à branch base.
 * Inclui alterações ainda não commitadas (o diff é contra a árvore de trabalho).
 * --relative limita a saída à pasta do workspace, mesmo se ela for subpasta do repositório.
 */
export function getChangedProtheusFiles(workspaceRoot: string, baseBranch: string): Promise<string[]> {
    const args = ['diff', '--name-only', '--diff-filter=ACMR', '--relative', baseBranch, '--'];

    return new Promise((resolve, reject) => {
        execFile('git', args, { cwd: workspaceRoot, windowsHide: true }, (error, stdout, stderr) => {
            if (error) {
                reject(new Error(explainGitError(stderr || error.message, baseBranch)));
                return;
            }
            const files = selectProtheusSources(stdout).map(file => path.resolve(workspaceRoot, file));
            resolve(files);
        });
    });
}

/** Confere se a branch base existe no repositório da pasta aberta. */
export function branchExists(workspaceRoot: string, branch: string): Promise<boolean> {
    return new Promise(resolve => {
        execFile(
            'git',
            ['rev-parse', '--verify', '--quiet', `${branch}^{commit}`],
            { cwd: workspaceRoot, windowsHide: true },
            error => resolve(!error)
        );
    });
}

function explainGitError(raw: string, baseBranch: string): string {
    const text = raw.toLowerCase();
    if (text.includes('not a git repository')) {
        return 'A pasta aberta não é um repositório Git. Abra a pasta que contém o .git do projeto.';
    }
    if (text.includes('unknown revision') || text.includes('bad revision') || text.includes('ambiguous argument')) {
        return `A branch base "${baseBranch}" não existe neste repositório. Ajuste "baseBranch" em .vscode/protheus-deploy.json.`;
    }
    return `Não foi possível listar as alterações no Git: ${raw.trim()}`;
}
