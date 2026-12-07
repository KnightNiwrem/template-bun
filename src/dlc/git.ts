/** Runs git in `repositoryDirectory` and returns its standard output; throws if git fails. */
export async function runGit(
  repositoryDirectory: string,
  gitArguments: string[],
  standardInput?: string,
): Promise<string> {
  const subprocess = Bun.spawn(['git', ...gitArguments], {
    cwd: repositoryDirectory,
    stdin: standardInput === undefined ? 'ignore' : new TextEncoder().encode(standardInput),
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const [output, errorOutput, exitCode] = await Promise.all([
    new Response(subprocess.stdout).text(),
    new Response(subprocess.stderr).text(),
    subprocess.exited,
  ]);
  if (exitCode !== 0) {
    throw new Error(`git ${gitArguments.join(' ')} failed: ${errorOutput.trim()}`);
  }
  return output;
}

/** Splits output from a git command run with `-z`, where every entry ends with a NUL. */
export function splitNulTerminated(output: string): string[] {
  return output.split('\0').slice(0, -1);
}
