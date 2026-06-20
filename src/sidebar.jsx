import React from 'react';
import { useNavigate } from 'react-router-dom';

const Sidebar = ({ role, activeTab, onTabChange }) => {
  const navigate = useNavigate();

  // Navigation Items list based on role
  const clientMenu = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', path: '/client' },
    { id: 'analytics', label: 'Analytics', icon: 'insights' },
    { id: 'assets', label: 'Assets', icon: 'account_balance_wallet' },
    { id: 'transactions', label: 'Transactions', icon: 'receipt_long' },
    { id: 'security', label: 'Security', icon: 'verified_user' },
    { id: 'company_policies', label: 'Company Policies', icon: 'policy' },
  ];

  const adminMenu = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'analytics', label: 'Analytics', icon: 'insights' },
    { id: 'security', label: 'Security', icon: 'verified_user', path: '/admin' },
    { id: 'assets', label: 'Assets', icon: 'account_balance_wallet' },
    { id: 'transactions', label: 'Transactions', icon: 'receipt_long' },
  ];

  const menuItems = role === 'admin' ? adminMenu : clientMenu;

  const handleNavClick = (item) => {
    if (item.path) {
      navigate(item.path);
    } else {
      if (onTabChange) {
        onTabChange(item.id);
      } else {
        alert(`${item.label} cluster module is offline. Undergoing node sync.`);
      }
    }
  };

  return (
    <aside className="fixed left-0 top-0 h-full hidden md:flex flex-col p-4 z-40 bg-slate-50/40 dark:bg-[#0f131d]/20 backdrop-blur-md border-r border-slate-200/50 dark:border-white/5 w-64 pt-20">
      <div className="mb-8 px-4 pt-2">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center">
            <span className="material-symbols-outlined text-primary dark:text-[#adc6ff]" style={{ fontVariationSettings: "'FILL' 1" }}>
              {role === 'admin' ? 'terminal' : 'dns'}
            </span>
          </div>
          <div>
            <h2 className="font-display-lg text-label-md font-bold text-on-surface dark:text-[#dfe2f1]">
              Core Terminal
            </h2>
            <p className="text-on-surface-variant dark:text-[#c2c6d6] text-[10px] uppercase tracking-widest">
              {role === 'admin' ? 'Node 01 • Active' : 'Operational Node 01'}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 flex flex-col gap-1">
        {menuItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item)}
              className={`w-full flex items-center gap-3 rounded-lg px-4 py-3 transition-all duration-200 text-left ${
                isActive
                  ? 'text-primary dark:text-[#adc6ff] bg-primary/10 border-l-2 border-primary dark:border-[#adc6ff] font-bold active:translate-x-1'
                  : 'text-on-surface-variant dark:text-[#c2c6d6] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <span className="material-symbols-outlined" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>
                {item.icon}
              </span>
              <span className="font-label-md">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto space-y-4 pb-4">
        <button 
          onClick={() => alert('Security Tier validation requested.')}
          className="w-full bg-primary/10 hover:bg-primary/20 dark:bg-tertiary-container dark:text-[#3e2400] text-primary py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
        >
          <span className="material-symbols-outlined">bolt</span> Upgrade Tier
        </button>
        <div className="flex flex-col gap-1 border-t border-slate-200/50 dark:border-white/10 pt-4 text-sm">
          <button 
            onClick={() => alert('Support ticket center offline.')}
            className="text-on-surface-variant dark:text-[#c2c6d6] hover:text-primary dark:hover:text-[#adc6ff] px-4 py-1.5 flex items-center gap-3 transition-colors text-left w-full"
          >
            <span className="material-symbols-outlined text-sm">help_outline</span>
            <span className="font-label-md">Support</span>
          </button>
          <button 
            onClick={() => alert('Local system logs terminal offline.')}
            className="text-on-surface-variant dark:text-[#c2c6d6] hover:text-primary dark:hover:text-[#adc6ff] px-4 py-1.5 flex items-center gap-3 transition-colors text-left w-full"
          >
            <span className="material-symbols-outlined text-sm">terminal</span>
            <span className="font-label-md">Logs</span>
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
