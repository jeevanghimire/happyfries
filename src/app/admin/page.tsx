import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getWinners } from '@/lib/supabase';
import AdminLoginForm from '@/components/AdminLoginForm';
import WinnersTable, { WinnerView } from '@/components/WinnersTable';

// Per-admin-session page (depends on the admin cookie), so it must be
// rendered dynamically at request time, not statically prerendered.
export const instant = false;

function formatPhone(phone: string, countryCode: string | null): string {
  const digits = phone.replace(/\D/g, '');
  // Only add parentheses when a country code (+977) was originally registered.
  if (countryCode) {
    return `(+977) ${digits}`;
  }
  // Otherwise show the raw 10-digit number with no parentheses.
  return digits;
}

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();

  if (!authenticated) {
    return <AdminLoginForm />;
  }

  const participants = await getWinners();
  const views: WinnerView[] = participants.map((w) => ({
    phone: formatPhone(w.phone, w.countryCode),
    email: w.email,
    discount: w.discount as number,
    spunAt: w.spun_at as string,
  }));

  return <WinnersTable winners={views} />;
}
