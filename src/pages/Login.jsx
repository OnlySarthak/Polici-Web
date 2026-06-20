import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import MockLoginSelector from '../components/MockLoginSelector';

const Login = () => {
  const { login, authLoading } = useAuth();
  const [role, setRole] = useState('client');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [loginError, setLoginError] = useState(null);

  const handleAuthRedirect = async (userData) => {
    setLoginError(null);
    try {
      await login(userData.email, userData.role);
      setIsSuccess(true);
    } catch (err) {
      setIsSuccess(false);
      setLoginError(err.message || 'Login failed.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setLoginError('Please fill in both fields.');
      return;
    }

    setLoginError(null);
    try {
      // Backend authenticates by email/username (password field is UI-only)
      await login(email, role);
      setIsSuccess(true);
    } catch (err) {
      setIsSuccess(false);
      setLoginError(err.message || 'Login failed. Please try again.');
    }
  };

  return (
    <div className="relative flex items-center justify-center min-h-screen bg-[#f4f7ff] dark:bg-[#0f131d] overflow-hidden text-on-surface dark:text-[#dfe2f1]">
      {/* Atmospheric Background Elements */}
      <div className="radial-glow top-[-300px] left-[-300px]"></div>
      <div 
        className="radial-glow bottom-[-400px] right-[-200px]" 
        style={{ background: 'radial-gradient(circle, rgba(0, 109, 72, 0.02) 0%, rgba(255, 255, 255, 0) 70%)' }}
      ></div>

      <main className="w-full max-w-[1440px] px-gutter flex flex-col items-center justify-center relative z-10">
        {/* Logo Section */}
        <div className="mb-8 flex flex-col items-center gap-2">
          <div className="w-14 h-14 rounded-xl bg-primary flex items-center justify-center mb-2 shadow-lg shadow-primary/20">
            <span className="material-symbols-outlined text-white text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
              security
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-background dark:text-[#dfe2f1] tracking-tight">POLICI</h1>
          <p className="font-label-sm text-label-sm text-on-surface-variant dark:text-[#c2c6d6] uppercase tracking-[0.25em]">
            Institutional Insurance
          </p>
        </div>

        {/* Login Card */}
        <div className="liquid-glass w-full max-w-[480px] p-lg rounded-2xl">
          <header className="mb-8">
            <h2 className="font-headline-md text-headline-md text-on-surface dark:text-[#dfe2f1] mb-2 font-semibold">
              Secure Authorization
            </h2>
            <p className="font-body-md text-body-md text-on-surface-variant dark:text-[#c2c6d6]">
              Access the underwriting terminal portal.
            </p>
          </header>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Role Selection */}
            <div className="space-y-3">
              <span className="font-label-sm text-label-sm text-on-surface-variant dark:text-[#c2c6d6] uppercase block font-bold">
                Access Tier
              </span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <button
                    type="button"
                    onClick={() => setRole('client')}
                    className={`w-full flex items-center justify-center gap-2 py-3 px-4 border rounded-xl cursor-pointer font-label-md text-label-md transition-all ${
                      role === 'client'
                        ? 'border-primary dark:border-[#adc6ff] bg-white dark:bg-[#1c1f2a] text-primary dark:text-[#adc6ff] shadow-md shadow-primary/10'
                        : 'border-outline-variant dark:border-[#424754] bg-surface-container-lowest/50 text-on-surface-variant dark:text-[#c2c6d6] hover:bg-white dark:hover:bg-[#1c1f2a] hover:border-outline'
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm">group</span>
                    Policy Holder
                  </button>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => setRole('admin')}
                    className={`w-full flex items-center justify-center gap-2 py-3 px-4 border rounded-xl cursor-pointer font-label-md text-label-md transition-all ${
                      role === 'admin'
                        ? 'border-primary dark:border-[#adc6ff] bg-white dark:bg-[#1c1f2a] text-primary dark:text-[#adc6ff] shadow-md shadow-primary/10'
                        : 'border-outline-variant dark:border-[#424754] bg-surface-container-lowest/50 text-on-surface-variant dark:text-[#c2c6d6] hover:bg-white dark:hover:bg-[#1c1f2a] hover:border-outline'
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm">shield_person</span>
                    Underwriter
                  </button>
                </div>
              </div>
            </div>

            {/* Input Groups */}
            <div className="space-y-5">
              <div className="group">
                <label className="font-label-sm text-label-sm text-on-surface-variant dark:text-[#c2c6d6] uppercase mb-1.5 block font-bold animate-pulse-slow" htmlFor="email">
                  Identity (Email)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <span className="material-symbols-outlined text-outline dark:text-[#8c909f] text-lg">alternate_email</span>
                  </div>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@organization.com"
                    className="w-full bg-white/60 dark:bg-[#1c1f2a]/60 border border-outline-variant dark:border-[#424754] rounded-xl py-4 pl-12 pr-4 font-body-md text-body-md text-on-surface dark:text-[#dfe2f1] placeholder:text-outline/40 transition-all focus:ring-2"
                  />
                </div>
              </div>

              <div className="group">
                <div className="flex justify-between items-center mb-1.5">
                  <label className="font-label-sm text-label-sm text-on-surface-variant dark:text-[#c2c6d6] uppercase block font-bold" htmlFor="password">
                    Secret Key
                  </label>
                  <button
                    type="button"
                    onClick={() => alert('Credentials recovery system link triggered.')}
                    className="font-label-sm text-label-sm text-primary dark:text-[#adc6ff] hover:underline font-semibold"
                  >
                    Credential Reset?
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <span className="material-symbols-outlined text-outline dark:text-[#8c909f] text-lg">lock</span>
                  </div>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-white/60 dark:bg-[#1c1f2a]/60 border border-outline-variant dark:border-[#424754] rounded-xl py-4 pl-12 pr-12 font-body-md text-body-md text-on-surface dark:text-[#dfe2f1] placeholder:text-outline/40 transition-all focus:ring-2"
                  />
                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-outline dark:text-[#8c909f] hover:text-on-surface dark:hover:text-[#dfe2f1] transition-colors"
                    >
                      <span className="material-symbols-outlined text-lg">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Security Check */}
            <div className="flex items-center gap-3">
              <input
                id="remember"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-5 h-5 rounded border-outline-variant dark:border-[#424754] bg-white dark:bg-[#1c1f2a] text-primary focus:ring-primary/20 cursor-pointer"
              />
              <label className="font-label-md text-label-md text-on-surface-variant dark:text-[#c2c6d6] cursor-pointer select-none" htmlFor="remember">
                Extend session for 8 hours
              </label>
            </div>

            {/* Inline error message */}
            {loginError && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-error/10 border border-error/30 text-error text-sm">
                <span className="material-symbols-outlined text-base">error</span>
                <span>{loginError}</span>
              </div>
            )}

            {/* Primary CTA */}
            <button
              type="submit"
              disabled={authLoading || isSuccess}
              className={`glint-button w-full font-label-md text-label-md py-4 rounded-xl flex items-center justify-center gap-2 font-bold transition-all ${
                isSuccess
                  ? 'bg-secondary text-on-secondary hover:bg-secondary/90'
                  : 'bg-primary dark:bg-primary-container text-on-primary dark:text-[#00285d]'
              }`}
            >
              {authLoading ? (
                <>
                  <span className="material-symbols-outlined animate-spin">sync</span>
                  Verifying Credentials...
                </>
              ) : isSuccess ? (
                <>
                  <span className="material-symbols-outlined">lock_open</span>
                  Access Granted
                </>
              ) : (
                <>
                  Authorize Terminal Access
                  <span className="material-symbols-outlined">chevron_right</span>
                </>
              )}
            </button>
          </form>

          <footer className="mt-8 pt-6 border-t border-outline-variant/30 dark:border-white/10 flex flex-col items-center gap-4">
            <p className="font-label-sm text-label-sm text-on-surface-variant dark:text-[#c2c6d6]">
              Requesting new coverage?
            </p>
            <button
              onClick={() => alert('Partner application portal offline.')}
              className="font-label-md text-label-md text-secondary dark:text-[#4edea3] border border-secondary/30 dark:border-[#4edea3]/30 bg-secondary-container/20 px-8 py-2.5 rounded-full hover:bg-secondary-container/40 dark:hover:bg-secondary-container/10 transition-all font-semibold"
            >
              Partner Application
            </button>
          </footer>
        </div>

        <MockLoginSelector onLoginSuccess={handleAuthRedirect} />

        {/* Footer Legal */}
        <div className="mt-12 flex items-center gap-8 text-on-surface-variant/60 dark:text-[#c2c6d6]/60 font-label-sm text-label-sm">
          <span>© 2024 Polici Insurance Group</span>
          <div className="flex items-center gap-6">
            <button onClick={() => alert('Regulatory information is read-only.')} className="hover:text-primary dark:hover:text-[#adc6ff] transition-colors underline decoration-primary/20 underline-offset-4">
              Regulatory Info
            </button>
            <button onClick={() => alert('Privacy protocols are compliant.')} className="hover:text-primary dark:hover:text-[#adc6ff] transition-colors underline decoration-primary/20 underline-offset-4">
              Privacy Protocol
            </button>
            <button onClick={() => alert('Help desk is currently syncing.')} className="hover:text-primary dark:hover:text-[#adc6ff] transition-colors underline decoration-primary/20 underline-offset-4">
              Support Desk
            </button>
          </div>
        </div>
      </main>

      {/* Decorative Corner Glows */}
      <div className="fixed bottom-0 right-0 p-8 z-10">
        <div className="liquid-glass bg-white/60 dark:bg-[#1c1f2a]/60 px-4 py-2.5 rounded-xl flex items-center gap-3 border-outline-variant/20 dark:border-white/10">
          <div className="w-2.5 h-2.5 rounded-full bg-secondary dark:bg-[#4edea3] animate-pulse shadow-sm shadow-secondary/50"></div>
          <span className="font-mono-data text-mono-data text-on-surface-variant dark:text-[#c2c6d6] font-medium text-[10px] uppercase tracking-widest">
            Network Secure • v2.1.0
          </span>
        </div>
      </div>
    </div>
  );
};

export default Login;
