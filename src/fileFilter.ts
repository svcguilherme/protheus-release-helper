import * as path from 'path';

export const PROTHEUS_SOURCE_EXTENSIONS: readonly string[] = ['.prw', '.prx', '.tlpp', '.aph', '.ahu', '.apl'];

export function parseGitDiffOutput(stdout: string): string[] {
    return stdout
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(line => line.length > 0);
}

export function isProtheusSource(file: string): boolean {
    return PROTHEUS_SOURCE_EXTENSIONS.includes(path.extname(file).toLowerCase());
}

export function selectProtheusSources(gitDiffStdout: string): string[] {
    return parseGitDiffOutput(gitDiffStdout).filter(isProtheusSource);
}
