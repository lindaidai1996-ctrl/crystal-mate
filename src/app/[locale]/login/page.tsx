import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/login-form';
import { SiteRegistrationFooter } from '@/components/site-registration-footer';
import loginStyles from '@/components/loginForm.module.css';

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const [{ locale }, { next }] = await Promise.all([params, searchParams]);
  const weddingAdmin = next === 'wedding-admin';
  if (await auth()) redirect(weddingAdmin ? '/wedding/admin' : `/${locale}/admin/products`);
  return (
    <div className={loginStyles.layout}>
      <LoginForm weddingAdmin={weddingAdmin} />
      <SiteRegistrationFooter />
    </div>
  );
}
