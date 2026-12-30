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
