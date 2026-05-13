export interface ProcessResult {
  readonly stdout: string;
  readonly stderr: string;
  readonly exitCode: number;
}

export interface ProcessRunner {
  run(command: string, args: ReadonlyArray<string>): Promise<ProcessResult>;
}
