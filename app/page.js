"use client";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/lib/translations';
import { supabase } from '@/lib/supabase';
import { useEffect, useState } from 'react';
import { Sprout, Zap, Users, ArrowRight, ShieldCheck } from 'lucide-react';

export default function Page() {
  const [mounted, setMounted] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const t = useTranslation();

  useEffect(() => {
    let ignore = false;
    async function loadSession() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!ignore) {
        setIsLoggedIn(!!session);
        setMounted(true);
      }
    }
    loadSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(!!session);
    });

    return () => {
      ignore = true;
      subscription.unsubscribe();
    };
  }, []);

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email.trim() || !password.trim()) {
      setError(t('fillAllFields'));
      return;
    }

    try {
      setLoading(true);
      if (isSigningUp) {
        const { error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password: password.trim(),
        });
        if (signUpError) {
          setError(signUpError.message || t('signUpError'));
          return;
        }
        setSuccess(t('signUpSuccess'));
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password.trim(),
        });
        if (signInError) {
          setError(signInError.message || t('signInError'));
          return;
        }
      }
    } finally {
      setLoading(false);
    }
  };

  if (!mounted) return null;

  if (!isLoggedIn) {
    return (
      <main className="min-h-[calc(100vh-64px)] w-full flex items-center justify-center p-4 bg-gray-50">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-deep-forest shadow-lg mb-4">
              <Sprout className="w-6 h-6 text-electric-aqua" />
            </div>
            <h1 className="text-2xl font-bold text-deep-forest">{t('welcomeTitle')}</h1>
            <p className="text-gray-500">{t('welcomeDescription')}</p>
          </div>

          <Card className="border-gray-200 shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl text-center">
                {isSigningUp ? t('createAccount') : t('signIn')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form className="space-y-4" onSubmit={handleAuth}>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">{t('email')}</label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="farmer@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">{t('password')}</label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>
                {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}
                {success && <p className="text-sm text-green-600 bg-green-50 p-2 rounded">{success}</p>}
                <Button type="submit" disabled={loading} className="w-full h-12 text-lg">
                  {loading ? t('processing') : isSigningUp ? t('signUp') : t('signIn')}
                </Button>
              </form>
              <div className="text-center">
                <button
                  type="button"
                  className="text-sm text-deep-forest hover:underline font-medium"
                  onClick={() => {
                    setIsSigningUp(!isSigningUp);
                    setError('');
                    setSuccess('');
                  }}
                >
                  {isSigningUp ? t('alreadyHaveAccount') : t('dontHaveAccount')}
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-64px)] w-full bg-white lg:h-[calc(100vh-64px)] lg:overflow-hidden flex flex-col">
      {/* Hero Section */}
      <div className="relative flex-1 overflow-hidden bg-deep-forest text-white px-4 sm:px-6 lg:px-8 flex flex-col justify-center py-10 lg:py-0">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
          <div className="absolute right-0 top-0 w-64 h-64 bg-electric-aqua rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
          <div className="absolute left-0 bottom-0 w-96 h-96 bg-electric-aqua rounded-full blur-3xl transform -translate-x-1/2 translate-y-1/2"></div>
          {/* Grid Pattern */}
          <div className="w-full h-full" style={{ backgroundImage: 'radial-gradient(#00FFFF 1px, transparent 1px)', backgroundSize: '30px 30px' }}></div>
        </div>

        <div className="relative max-w-7xl mx-auto z-10 w-full">
          <div className="max-w-3xl space-y-6 lg:space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm text-electric-aqua text-sm font-medium">
              <Zap className="w-4 h-4" />
              <span>{t('aiDiagnosisSpeed')}</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-tight">
              {t('welcomeTitle')}
            </h1>

            <p className="text-lg sm:text-xl text-gray-300 max-w-2xl leading-relaxed">
              {t('welcomeDescription')}
            </p>

            <div className="flex flex-col sm:flex-row gap-4 pt-4 lg:pt-2">
              <Button asChild className="h-14 px-8 text-lg bg-electric-aqua text-deep-forest hover:bg-electric-aqua/90 shadow-lg shadow-electric-aqua/20">
                <a href="/upload">
                  {t('startDiagnosis')} <ArrowRight className="ml-2 w-5 h-5" />
                </a>
              </Button>
              <Button asChild variant="outline" className="h-14 px-8 text-lg border-white/30 text-white hover:bg-white/10 bg-transparent">
                <a href="/history">{t('viewHistory')}</a>
              </Button>
            </div>

            <div className="pt-8 lg:pt-6 flex items-center gap-6 text-sm text-gray-400">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-electric-aqua" />
                <span>{t('accuracy')}</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-electric-aqua" />
                <span>{t('farmersCount')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features / How it Works */}
      <div className="shrink-0 w-full bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-8 lg:py-6">
          <div className="grid grid-cols-3 gap-2 sm:gap-8">
            <Card className="border-none shadow-lg bg-gray-50/50">
              <CardContent className="p-2 sm:pt-6 sm:space-y-4 text-center sm:text-left flex flex-col items-center sm:items-start h-full">
                <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-lg bg-green-100 flex items-center justify-center text-green-600 font-bold text-sm sm:text-xl mb-2 sm:mb-0 shrink-0">1</div>
                <h3 className="text-xs sm:text-xl font-bold text-gray-900 mb-1 sm:mb-0 leading-tight">{t('snapPhoto')}</h3>
                <p className="text-[10px] sm:text-base text-gray-600 leading-tight">{t('howItWorksStep1')}</p>
              </CardContent>
            </Card>
            <Card className="border-none shadow-lg bg-gray-50/50">
              <CardContent className="p-2 sm:pt-6 sm:space-y-4 text-center sm:text-left flex flex-col items-center sm:items-start h-full">
                <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm sm:text-xl mb-2 sm:mb-0 shrink-0">2</div>
                <h3 className="text-xs sm:text-xl font-bold text-gray-900 mb-1 sm:mb-0 leading-tight">{t('instantAnalysis')}</h3>
                <p className="text-[10px] sm:text-base text-gray-600 leading-tight">{t('howItWorksStep2')}</p>
              </CardContent>
            </Card>
            <Card className="border-none shadow-lg bg-gray-50/50">
              <CardContent className="p-2 sm:pt-6 sm:space-y-4 text-center sm:text-left flex flex-col items-center sm:items-start h-full">
                <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600 font-bold text-sm sm:text-xl mb-2 sm:mb-0 shrink-0">3</div>
                <h3 className="text-xs sm:text-xl font-bold text-gray-900 mb-1 sm:mb-0 leading-tight">{t('getTreatment')}</h3>
                <p className="text-[10px] sm:text-base text-gray-600 leading-tight">{t('howItWorksStep3')}</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
