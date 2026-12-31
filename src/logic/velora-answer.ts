/** AC-12: only 200 with Velora's own name means that Velora is running. */
export function isVeloraAnswer(answer: { status: number; body: unknown }, app: string): boolean {
  const { status, body } = answer;
  return (
    status === 200 && typeof body === 'object' && body !== null && 'app' in body && body.app === app
  );
}
