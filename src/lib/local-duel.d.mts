export function localDuel(): Promise<{
  call(id: string, body: Record<string, unknown>): Promise<unknown>
}>;
