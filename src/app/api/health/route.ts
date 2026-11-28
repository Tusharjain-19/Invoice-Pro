export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ app: 'InvoicePro', status: 'ok' });
}
