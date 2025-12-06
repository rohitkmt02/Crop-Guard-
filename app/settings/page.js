import { cookies } from 'next/headers';
import SettingsPageClient from './SettingsPageClient';
import { loadLocaleMessages } from '@/lib/translations';

export default async function SettingsPage() {
  const cookieStore = await cookies();
  const locale = cookieStore.get('lang')?.value || 'en';
  const messages = loadLocaleMessages(locale);
  const initialPrivacy = cookieStore.get('privacy')?.value === '1';

  return (
    <SettingsPageClient
      locale={locale}
      messages={messages}
      initialPrivacy={initialPrivacy}
    />
  );
}
