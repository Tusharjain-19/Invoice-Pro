import { redirect } from 'next/navigation';

/** Keep old bookmarks useful after removing the standalone POS counter. */
export default function LegacyPosRedirect() {
  redirect('/invoices/create');
}
