import React, { useState } from 'react';
import { Lock, Mail, Eye, EyeOff, ShieldCheck, X, AlertTriangle, Loader2, Smartphone } from 'lucide-react';
import { api } from '../lib/api';
import BidHiveLogo from './BidHiveLogo';
import { User } from '../types';

interface PortalLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
  currentUser?: User | null;
}

export default function PortalLoginModal({
  isOpen,
  onClose,
  onSuccess,
  currentUser,
}: PortalLoginModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // MFA step
  const [mfaUserId, setMfaUserId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');

  if (!isOpen) return null;

  const verifyPortalAuthorization = async () => {
    const session = await api.getPortalSession();
    if (!session?.authorized || !session?.user) {
      throw new Error('Only authorized Sellers and the Marketplace Owner can access this portal.');
    }
    onSuccess(session.user);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await api.login({ email: email.trim(), password });
      if (res?.requires2FA) {
        setMfaUserId(res.userId);
        setMfaCode('');
        setLoading(false);
        return;
      }
      await verifyPortalAuthorization();
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Check your credentials or role permissions.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaUserId || !mfaCode.trim()) return;
    setError(null);
    setLoading(true);
    try {
      await api.verify2FA(mfaUserId, mfaCode.trim());
      await verifyPortalAuthorization();
    } catch (err: any) {
      setError(err.message || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleGooglePortalLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      await api.loginWithGoogle();
      await verifyPortalAuthorization();
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed or account is not authorized for portal access.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
      <div className="relative w-full max-w-md bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Top Accent */}
        <div className="bg-[#18181B] px-6 py-5 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <BidHiveLogo variant="compact" size="sm" />
            <div>
              <div className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#D99000]" />
                <h2 className="text-sm font-extrabold tracking-tight">Seller & Owner Portal</h2>
              </div>
              <p className="text-[11px] text-slate-400">Protected BidHive Nepal Management Access</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {currentUser && currentUser.role === 'BIDDER' && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#D99000] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Signed in as {currentUser.name} ({currentUser.role})</p>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  Sign in with an authorized <strong>Seller</strong> or <strong>Owner / Admin</strong> account to enter the management portal.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!mfaUserId ? (
            <>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#18181B]">Authorized Account Email</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter seller or owner email"
                      className="w-full h-10 bg-[#F7F7F5] border border-[#E5E7EB] rounded-lg pl-9 pr-3 text-xs text-[#18181B] focus:outline-none focus:bg-white focus:border-[#D99000]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#18181B]">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-10 bg-[#F7F7F5] border border-[#E5E7EB] rounded-lg pl-9 pr-9 text-xs text-[#18181B] focus:outline-none focus:bg-white focus:border-[#D99000]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#18181B] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 bg-[#18181B] hover:bg-black text-white font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-3.5 h-3.5 text-[#D99000]" />}
                  <span>{loading ? 'Verifying Access...' : 'Unlock Management Portal'}</span>
                </button>
              </form>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-[#E5E7EB]" />
                <span className="text-[11px] text-[#6B7280]">Or</span>
                <div className="flex-1 h-px bg-[#E5E7EB]" />
              </div>

              <button
                type="button"
                onClick={handleGooglePortalLogin}
                disabled={loading}
                className="w-full h-10 bg-white border border-[#E5E7EB] hover:bg-gray-50 text-[#18181B] font-semibold text-xs rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Continue with Google</span>
              </button>
            </>
          ) : (
            <form onSubmit={handleVerifyMfa} className="space-y-4">
              <div className="text-center space-y-1">
                <Smartphone className="w-6 h-6 text-[#D99000] mx-auto" />
                <h3 className="text-sm font-bold text-[#18181B]">Two-Factor Verification</h3>
                <p className="text-xs text-[#6B7280]">Enter the 6-digit code sent to your email.</p>
              </div>

              <input
                type="text"
                required
                maxLength={6}
                placeholder="123456"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/[^0-9]/g, ''))}
                className="w-full h-11 border border-[#E5E7EB] rounded-lg text-center font-mono font-bold text-lg text-[#18181B] focus:outline-none focus:border-[#D99000]"
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 bg-[#D99000] hover:bg-[#B87500] text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
              >
                {loading ? 'Verifying...' : 'Verify & Open Portal'}
              </button>
            </form>
          )}

          <p className="text-[11px] text-[#6B7280] text-center leading-relaxed border-t border-[#E5E7EB] pt-3">
            Permissions are enforced server-side via JWT & PostgreSQL user roles. Unauthorized access attempts are audited.
          </p>
        </div>
      </div>
    </div>
  );
}
