import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { useNavigate } from 'react-router-dom';

const Header = ({ role }) => {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate('/');
  };

  return (
    <header className="fixed top-0 w-full z-50 bg-white/30 dark:bg-[#0f131d]/30 backdrop-blur-xl border-b border-slate-200/50 dark:border-white/10 flex justify-between items-center px-6 h-16 shadow-sm">
      <div className="flex items-center gap-8">
        <span 
          onClick={handleLogout}
          className="font-display-lg text-headline-md font-semibold tracking-tight text-on-background dark:text-[#dfe2f1] cursor-pointer"
        >
          Polici Insurance
        </span>
        <nav className="hidden md:flex gap-6">
          <a className="text-primary dark:text-[#adc6ff] font-bold border-b-2 border-primary dark:border-[#adc6ff] pb-1" href="#market">Market</a>
          <a className="text-on-surface-variant dark:text-[#c2c6d6] font-medium hover:text-primary dark:hover:text-[#adc6ff] transition-colors duration-300" href="#exchange">Exchange</a>
          <a className="text-on-surface-variant dark:text-[#c2c6d6] font-medium hover:text-primary dark:hover:text-[#adc6ff] transition-colors duration-300" href="#vault">Vault</a>
        </nav>
      </div>

      <div className="flex items-center gap-4">
        {/* Animated Theme Toggle */}
        <button 
          onClick={toggleTheme}
          className={`relative w-14 h-7 rounded-full flex items-center p-1 transition-colors duration-500 shadow-inner overflow-hidden ${
            theme === 'dark' ? 'bg-slate-800' : 'bg-surface-container'
          }`}
          id="theme-toggle"
          title="Toggle Theme"
        >
          <div 
            className={`w-5 h-5 rounded-full transition-transform duration-500 flex items-center justify-center ${
              theme === 'dark' ? 'bg-indigo-400 translate-x-[28px]' : 'bg-yellow-500 translate-x-0'
            }`}
            id="toggle-circle"
          >
            <span className="material-symbols-outlined text-[14px] text-white" id="toggle-icon">
              {theme === 'dark' ? 'dark_mode' : 'light_mode'}
            </span>
          </div>
        </button>

        <button className="material-symbols-outlined text-on-surface-variant dark:text-[#c2c6d6] hover:text-primary dark:hover:text-[#adc6ff] transition-all relative">
          notifications
          <span className="absolute top-0 right-0 w-2 h-2 bg-error rounded-full"></span>
        </button>

        <button className="material-symbols-outlined text-on-surface-variant dark:text-[#c2c6d6] hover:text-primary dark:hover:text-[#adc6ff] transition-all">
          settings
        </button>

        {role === 'admin' && (
          <div className="h-8 w-8 rounded-full overflow-hidden border border-outline-variant dark:border-[#424754]">
            <img 
              className="w-full h-full object-cover" 
              alt="Admin Profile"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBJKZYuodjW7178yZV0vi7KYl06cubpSWl2C6eAKaVSEDfDYubK6jLtx3px4kt-w2M0GzT1n_-JFpDWRebe4EZ0utJMqW_KSAPHYb4D6f2PENBEKg9Y_BDy6noYYxI-Kb1BwJDUZKiL5so_WOuAiOWU8fzxq9ig6jW-44RC5ssVWseRPCRqZh_gyNddv-oaQl71IRf8MfL5ZHs5iWl9HaUbz8CJZXKA2HVUdBe4tn55YVvCgZeC5O_i"
            />
          </div>
        )}

        <button className="bg-primary dark:bg-primary-container text-on-primary dark:text-[#00285d] px-6 py-2 rounded-xl font-bold transition-all hover:scale-[1.02] active:scale-[0.98] text-sm">
          Connect Wallet
        </button>
        
        <button 
          onClick={handleLogout}
          className="material-symbols-outlined text-on-surface-variant dark:text-[#c2c6d6] hover:text-error transition-all"
          title="Logout"
        >
          logout
        </button>
      </div>
    </header>
  );
};

export default Header;
