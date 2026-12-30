import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeSlash, WarningCircle } from '@phosphor-icons/react';
import type { UserProfile } from '../../types/plan.ts';
import { api } from '../../api/client.ts';
import { BrandMark } from '../ui/BrandMark.tsx';

interface AuthViewProps {
  initialMode: 'login' | 'register';
  onSuccess: (user: UserProfile) => void;
  onBackHome: () => void;
  onContinueGuest: () => void;
}

export function AuthView({
  initialMode,
  onSuccess,
  onBackHome,
  onContinueGuest,
}: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [studioName, setStudioName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (mode === 'register' && name.trim().length < 2) {
      setError('Enter your full name to register.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    try {
      const res =
        mode === 'register'
          ? await api.register({
              name: name.trim(),
              email: trimmedEmail,
              studioName: studioName.trim() || undefined,
              password,
            })
          : await api.login({ email: trimmedEmail, password });
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EAE6DC] text-[#282A29] flex flex-col">
      <div className="p-6 flex items-center justify-between max-w-6xl w-full mx-auto">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 title-4 text-[#4D4B46] hover:text-[#282A29] transition-colors"
        >
          <ArrowLeft size={16} />
          <span>Back to overview</span>
        </button>
        <div className="flex items-center gap-2">
          <BrandMark size={22} />
          <span className="title-4 font-semibold">PlanCraft</span>
        </div>
      </div>

      <main className="flex-1 flex items-center justify-center px-4 pb-16">
        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] overflow-hidden">
          {/* Editorial architectural visual panel */}
          <div className="hidden md:flex flex-col justify-between p-10 bg-[#282A29] text-[#FBF9F5] relative overflow-hidden">
            <div>
              <p className="caption-3 text-[#9DAA96] mb-3">Local studio workspace</p>
              <h1 className="heading-4 text-[#FBF9F5] mb-4">
                Keep every floor plan organized and backed up
              </h1>
              <p className="body-6 text-[#DDD7C9]">
                Your projects, rooms, layers, furniture arrangements, and preferences save directly to structured local JSON files with snapshot recovery.
              </p>
            </div>

            <div className="mt-10 p-4 rounded-xl bg-[#312E29] border border-[#433F38]">
              <svg viewBox="0 0 260 130" className="w-full h-auto" aria-hidden="true">
                <defs>
                  <pattern id="auth-grid" width="16" height="16" patternUnits="userSpaceOnUse">
                    <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#433F38" strokeWidth="0.6" />
                  </pattern>
                </defs>
                <rect width="260" height="130" fill="url(#auth-grid)" />
                <rect x="24" y="20" width="212" height="90" fill="none" stroke="#EAE6DC" strokeWidth="3.5" />
                <line x1="126" y1="20" x2="126" y2="110" stroke="#EAE6DC" strokeWidth="2.5" />
                <line x1="126" y1="68" x2="236" y2="68" stroke="#EAE6DC" strokeWidth="2.5" />
                <line x1="60" y1="20" x2="104" y2="20" stroke="#9DAA96" strokeWidth="3.5" />
                <path d="M126 38 A22 22 0 0 1 148 60" fill="none" stroke="#B9664D" strokeWidth="1.2" strokeDasharray="3 2" />
                <line x1="126" y1="38" x2="126" y2="60" stroke="#B9664D" strokeWidth="1.8" />
                <text x="74" y="68" textAnchor="middle" fill="#EAE6DC" fontSize="9" fontFamily="Manrope, sans-serif">Living</text>
                <text x="180" y="47" textAnchor="middle" fill="#EAE6DC" fontSize="9" fontFamily="Manrope, sans-serif">Suite</text>
                <text x="180" y="93" textAnchor="middle" fill="#EAE6DC" fontSize="9" fontFamily="Manrope, sans-serif">Kitchen</text>
              </svg>
            </div>
          </div>

          {/* Auth Form */}
          <div className="p-6 md:p-10 flex flex-col justify-center">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EAE6DC] mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`flex-1 py-2 rounded-md button-sm transition-colors duration-300 ${
                  mode === 'login' ? 'bg-[#FBF9F5] text-[#282A29]' : 'text-[#5B554B] hover:text-[#282A29]'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`flex-1 py-2 rounded-md button-sm transition-colors duration-300 ${
                  mode === 'register' ? 'bg-[#FBF9F5] text-[#282A29]' : 'text-[#5B554B] hover:text-[#282A29]'
                }`}
              >
                Create account
              </button>
            </div>

            <h2 className="heading-5 text-[#282A29] mb-1">
              {mode === 'login' ? 'Welcome back' : 'Create your workspace'}
            </h2>
            <p className="body-6 text-[#66625A] mb-6">
              {mode === 'login'
                ? 'Sign in to access your saved floor plans and templates.'
                : 'Register locally to save projects, backups, and preferences.'}
            </p>

            {error && (
              <div
                role="alert"
                className="mb-4 px-3.5 py-2.5 rounded-lg bg-[#F8E5E3] border border-[#D7A39E] text-[#6B2121] flex items-start gap-2.5 body-6"
              >
                <WarningCircle size={17} className="shrink-0 mt-0.5 text-[#9B2F2F]" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label htmlFor="auth-name" className="block caption-3 text-[#4D4B46] mb-1.5">
                      Full name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Dana Alvarez"
                      autoComplete="name"
                      required
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] text-[#282A29] placeholder:text-[#8E8677] body-6 focus:bg-[#FBF9F5]"
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-studio" className="block caption-3 text-[#4D4B46] mb-1.5">
                      Studio or practice (optional)
                    </label>
                    <input
                      id="auth-studio"
                      type="text"
                      value={studioName}
                      onChange={(e) => setStudioName(e.target.value)}
                      placeholder="Alvarez Drafting"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] text-[#282A29] placeholder:text-[#8E8677] body-6 focus:bg-[#FBF9F5]"
                    />
                  </div>
                </>
              )}

              <div>
                <label htmlFor="auth-email" className="block caption-3 text-[#4D4B46] mb-1.5">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@studio.com"
                  autoComplete="email"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] text-[#282A29] placeholder:text-[#8E8677] body-6 focus:bg-[#FBF9F5]"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block caption-3 text-[#4D4B46] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    required
                    className="w-full px-3.5 py-2.5 pr-11 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] text-[#282A29] placeholder:text-[#8E8677] body-6 focus:bg-[#FBF9F5]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#66625A] hover:text-[#282A29]"
                  >
                    {showPassword ? <EyeSlash size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#9E4F38] text-[#FBF9F5] hover:bg-[#87412D] disabled:opacity-60 active:scale-[0.98] transition-all duration-300 button-md"
              >
                <span>
                  {loading
                    ? mode === 'login'
                      ? 'Signing in...'
                      : 'Creating workspace...'
                    : mode === 'login'
                    ? 'Sign in to PlanCraft'
                    : 'Create workspace'}
                </span>
                <ArrowRight size={17} />
              </button>
            </form>

            <div className="h-px w-full bg-[#E2DCD0] my-6" />

            <button
              type="button"
              onClick={onContinueGuest}
              className="w-full py-2.5 px-4 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] text-[#282A29] hover:bg-[#EAE6DC] transition-colors button-sm"
            >
              Open studio without an account
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
