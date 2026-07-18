import React, { useState, useEffect, useRef, useCallback } from 'react';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { getDashboard } from '../api/dashboard';
import { sendChatMessage, streamChatMessage } from '../api/chat';

// Generate a stable session ID for this browser tab
const SESSION_ID = crypto.randomUUID ? crypto.randomUUID() : `session-${Date.now()}`;

const ClientDashboard = () => {
  const { user: authUser, dashboardData: authDashboard } = useAuth();

  // Dashboard data – prefer context data, fall back to a local fetch
  const [dashboardData, setDashboardData] = useState(authDashboard || null);
  const [dataLoading, setDataLoading] = useState(!authDashboard);
  const [dataError, setDataError] = useState(null);

  const [activeDrawer, setActiveDrawer] = useState({
    isOpen: false,
    type: null,
    data: null,
  });

  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    {
      id: 1,
      sender: 'owl',
      text: 'Hello! I am your Polici AI assistant. I can answer questions about your insurance policy, coverage details, application status, and more. How can I help you today?',
    },
  ]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Fetch dashboard data on mount if not already in context
  useEffect(() => {
    if (authDashboard) {
      setDashboardData(authDashboard);
      setDataLoading(false);
      return;
    }
    const fetchData = async () => {
      try {
        const data = await getDashboard();
        setDashboardData(data);
      } catch (err) {
        setDataError(err.message || 'Failed to load dashboard data.');
      } finally {
        setDataLoading(false);
      }
    };
    fetchData();
  }, [authDashboard]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleDrawerOpen = (type, data) => {
    setActiveDrawer({ isOpen: true, type, data });
  };

  const handleDrawerClose = () => {
    setActiveDrawer((prev) => ({ ...prev, isOpen: false }));
  };

  const toggleChatbot = () => setIsChatbotOpen(!isChatbotOpen);

  const handleSendChatMessage = useCallback(async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatLoading) return;

    const userMsg = { id: Date.now(), sender: 'user', text: chatInput };
    setChatMessages((prev) => [...prev, userMsg]);
    const promptText = chatInput;
    setChatInput('');
    setIsChatLoading(true);

    const botMsgId = Date.now() + 1;
    // Create an initial placeholder message for the bot
    setChatMessages((prev) => [
      ...prev,
      { id: botMsgId, sender: 'owl', text: '', status: 'Connecting...' },
    ]);

    try {
      await streamChatMessage(promptText, SESSION_ID, (event) => {
        setChatMessages((prev) => 
          prev.map(msg => {
            if (msg.id === botMsgId) {
              if (event.type === 'status') {
                return { ...msg, status: event.message };
              } else if (event.type === 'answer_chunk') {
                return { ...msg, text: msg.text + event.chunk, status: null };
              } else if (event.type === 'error') {
                return { ...msg, text: `Error: ${event.message}`, status: null };
              } else if (event.type === 'complete') {
                return { ...msg, status: null };
              }
            }
            return msg;
          })
        );
      });
    } catch (err) {
      setChatMessages((prev) => 
        prev.map(msg => 
          msg.id === botMsgId 
            ? { ...msg, text: `Sorry, I encountered an error: ${err.message}. Please try again.`, status: null } 
            : msg
        )
      );
    } finally {
      setIsChatLoading(false);
    }
  }, [chatInput, isChatLoading]);

  // Derived display values from real API data
  const userData = dashboardData?.user;
  const insurance = dashboardData?.insurance;
  const application = dashboardData?.application;
  const vehicles = userData?.vehicles || [];

  // Map denial tags to readable strings
  const denialTags = application?.denial_tags
    ? (Array.isArray(application.denial_tags)
        ? application.denial_tags
        : String(application.denial_tags).split(',').map((t) => t.trim()).filter(Boolean))
    : [];

  // Application status display helpers
  const getApplicationStatusClass = (status) => {
    if (!status) return 'bg-surface-container dark:bg-slate-800 text-on-surface-variant dark:text-[#c2c6d6]';
    const s = status.toLowerCase();
    if (s === 'approved') return 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-[#4edea3]';
    if (s === 'denied' || s === 'rejected') return 'bg-error-container/30 dark:bg-red-950 text-error dark:text-red-300';
    return 'bg-surface-container dark:bg-slate-800 text-on-surface-variant dark:text-[#c2c6d6]';
  };

  // Loading / error states
  if (dataLoading) {
    return (
      <div className="min-h-screen bg-transparent relative text-on-surface dark:text-[#dfe2f1] flex items-center justify-center">
        <Header role="client" />
        <Sidebar role="client" activeTab="dashboard" />
        <div className="md:ml-64 flex flex-col items-center gap-4 animate-pulse">
          <span className="material-symbols-outlined text-5xl text-primary dark:text-[#adc6ff] animate-spin">sync</span>
          <p className="text-on-surface-variant dark:text-[#c2c6d6]">Loading your dashboard…</p>
        </div>
      </div>
    );
  }

  if (dataError) {
    return (
      <div className="min-h-screen bg-transparent relative text-on-surface dark:text-[#dfe2f1] flex items-center justify-center">
        <Header role="client" />
        <Sidebar role="client" activeTab="dashboard" />
        <div className="md:ml-64 flex flex-col items-center gap-4 text-error">
          <span className="material-symbols-outlined text-5xl">error</span>
          <p>{dataError}</p>
        </div>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-transparent relative text-on-surface dark:text-[#dfe2f1]">
      <Header role="client" />
      <Sidebar role="client" activeTab="dashboard" />

      {/* Main Content */}
      <main className="md:ml-64 pt-24 px-8 max-w-[1600px] mx-auto min-h-screen pb-32 relative z-10">
        {/* Welcome Section */}
        <section className="mb-12">
          <div className="flex flex-col md:flex-row justify-between items-end gap-6">
            <div>
              <h1 className="font-headline-xl text-headline-xl text-on-surface dark:text-[#dfe2f1]">
                Welcome, {userData?.full_name || 'Policyholder'}
              </h1>
              <p className="text-on-surface-variant dark:text-[#c2c6d6] font-body-md">
                {userData?.email || ''}
                {vehicles.length > 0 && ` • ${vehicles.length} Vehicle${vehicles.length > 1 ? 's' : ''} Registered`}
              </p>
            </div>
            <div>
              <div className="glass-card px-6 py-4 rounded-2xl text-right">
                <span className="text-label-caps block text-outline dark:text-[#8c909f]">POLICY STATUS</span>
                <span className={`font-headline-lg text-headline-lg ${
                  insurance ? 'text-emerald-600 dark:text-[#4edea3]' : 'text-on-surface-variant dark:text-[#c2c6d6]'
                }`}>
                  {insurance ? 'Active' : 'No Active Policy'}
                </span>
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {/* Active Policies Section */}
            <div>
              <h3 className="font-headline-lg text-headline-lg mb-6 flex items-center gap-2 text-on-surface dark:text-[#dfe2f1]">
                <span className="material-symbols-outlined text-primary dark:text-[#adc6ff]">verified</span>
                Active Policies
              </h3>
              {insurance ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Real Insurance Policy Card */}
                  <div
                    onClick={() => handleDrawerOpen('policy', {
                      id: insurance.policy_id,
                      title: insurance.title,
                      coverage: typeof insurance.coverage_details === 'object'
                        ? JSON.stringify(insurance.coverage_details, null, 2)
                        : String(insurance.coverage_details || 'See full policy document for coverage details.'),
                      asset: insurance.vehicle
                        ? `${insurance.vehicle.make || ''} ${insurance.vehicle.model || ''} (${insurance.vehicle.year || ''})`.trim()
                        : 'N/A',
                      assetType: insurance.vehicle?.vehicle_type || 'N/A',
                      registration: insurance.vehicle?.registration_number || 'N/A',
                    })}
                    className="glass-card p-6 rounded-3xl relative overflow-hidden group hover:scale-[1.01] transition-transform duration-300 cursor-pointer"
                  >
                    <div className="absolute -right-4 -top-4 w-24 h-24 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-all"></div>
                    <div className="flex justify-between items-start mb-4">
                      <div className="bg-primary/10 text-primary dark:text-[#adc6ff] p-2 rounded-xl">
                        <span className="material-symbols-outlined">verified_user</span>
                      </div>
                      <span className="text-label-caps text-outline dark:text-[#8c909f]">{insurance.policy_id}</span>
                    </div>
                    <h4 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface dark:text-[#dfe2f1] mb-2 font-semibold">
                      {insurance.title}
                    </h4>
                    {insurance.vehicle && (
                      <p className="text-on-surface-variant dark:text-[#c2c6d6] font-body-sm mb-4">
                        {insurance.vehicle.make} {insurance.vehicle.model} • {insurance.vehicle.year} • {insurance.vehicle.fuel_type}
                      </p>
                    )}
                    <div className="flex justify-between items-center">
                      <span className="bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-[#4edea3] text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-wider">
                        Active
                      </span>
                      <button className="text-primary dark:text-[#adc6ff] font-bold text-sm flex items-center gap-1 group/btn">
                        View Details
                        <span className="material-symbols-outlined text-sm group-hover/btn:translate-x-1 transition-transform">arrow_forward</span>
                      </button>
                    </div>
                  </div>

                  {/* Vehicle card if available */}
                  {vehicles.length > 0 && (
                    <div
                      onClick={() => handleDrawerOpen('policy', {
                        id: vehicles[0].registration_number,
                        title: `${vehicles[0].make} ${vehicles[0].model}`,
                        coverage: `Insured Declared Value: $${vehicles[0].insured_declared_value?.toLocaleString() || 'N/A'}`,
                        asset: `${vehicles[0].make} ${vehicles[0].model} (${vehicles[0].year})`,
                        assetType: vehicles[0].vehicle_type,
                        registration: vehicles[0].registration_number,
                      })}
                      className="glass-card p-6 rounded-3xl relative overflow-hidden group hover:scale-[1.01] transition-transform duration-300 cursor-pointer"
                    >
                      <div className="absolute -right-4 -top-4 w-24 h-24 bg-tertiary/5 rounded-full blur-2xl group-hover:bg-tertiary/10 transition-all"></div>
                      <div className="flex justify-between items-start mb-4">
                        <div className="bg-tertiary/10 text-tertiary dark:text-tertiary-fixed p-2 rounded-xl">
                          <span className="material-symbols-outlined">directions_car</span>
                        </div>
                        <span className="text-label-caps text-outline dark:text-[#8c909f]">{vehicles[0].registration_number}</span>
                      </div>
                      <h4 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface dark:text-[#dfe2f1] mb-2 font-semibold">
                        {vehicles[0].make} {vehicles[0].model}
                      </h4>
                      <p className="text-on-surface-variant dark:text-[#c2c6d6] font-body-sm mb-6">
                        {vehicles[0].vehicle_type} • {vehicles[0].fuel_type} • {vehicles[0].year}
                      </p>
                      <div className="flex justify-between items-center">
                        <span className="bg-primary/10 text-primary dark:text-[#adc6ff] text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-wider">
                          Registered
                        </span>
                        <button className="text-primary dark:text-[#adc6ff] font-bold text-sm flex items-center gap-1 group/btn">
                          View Details
                          <span className="material-symbols-outlined text-sm group-hover/btn:translate-x-1 transition-transform">arrow_forward</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="glass-card p-8 rounded-3xl text-center text-on-surface-variant dark:text-[#c2c6d6]">
                  <span className="material-symbols-outlined text-4xl mb-3 block text-outline">policy</span>
                  <p>No active insurance policies found.</p>
                </div>
              )}
            </div>

            {/* Company Policies Catalog */}
            <div className="space-y-6">
              <h3 className="font-headline-lg text-headline-lg flex items-center gap-2 text-on-surface dark:text-[#dfe2f1]">
                <span className="material-symbols-outlined text-primary dark:text-[#adc6ff]">library_books</span>
                Company Policies Catalog
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Policy Card 1 */}
                <div 
                  onClick={() => handleDrawerOpen('company_policy', {
                    id: 'POL-COMP-092',
                    title: 'Comprehensive Health Shield',
                    description: 'Full-spectrum medical coverage including outpatient care and diagnostic imaging services.',
                    status: 'Global Standard',
                    vehicleType: 'N/A'
                  })}
                  className="bg-white/40 dark:bg-[#1c1f2a]/40 backdrop-blur-xl rounded-2xl p-6 shadow-sm border border-white/20 dark:border-white/5 hover:border-primary/40 dark:hover:border-[#adc6ff]/40 transition-colors cursor-pointer group"
                >
                  <div className="flex justify-between items-start mb-4">
                    <span className="bg-surface-container dark:bg-slate-800 text-on-surface-variant dark:text-[#c2c6d6] text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                      Public / Read-Only
                    </span>
                    <span className="text-label-caps text-outline dark:text-[#8c909f] text-[10px]">POL-COMP-092</span>
                  </div>
                  <h4 className="font-bold text-on-surface dark:text-[#dfe2f1] mb-2 group-hover:text-primary dark:group-hover:text-[#adc6ff] transition-colors">
                    Comprehensive Health Shield
                  </h4>
                  <p className="text-on-surface-variant dark:text-[#c2c6d6] text-body-sm mb-4">
                    Full-spectrum medical coverage including outpatient care and diagnostic imaging services.
                  </p>
                  <div className="pt-4 border-t border-white/20 dark:border-white/5">
                    <span className="text-[10px] font-label-caps text-outline dark:text-[#8c909f] uppercase">Coverage Status</span>
                    <p className="text-body-sm font-medium">Global Standard</p>
                  </div>
                </div>

                {/* Policy Card 2 */}
                <div 
                  onClick={() => handleDrawerOpen('company_policy', {
                    id: 'POL-AUTO-771',
                    title: 'Executive Fleet Protection',
                    description: 'Premium liability and collision coverage for high-value corporate assets. Policy holders are eligible for tier-one rapid response assistance and integrated telematics monitoring.',
                    status: '$500k / Unit',
                    vehicleType: '4-wheeler'
                  })}
                  className="bg-white/40 dark:bg-[#1c1f2a]/40 backdrop-blur-xl rounded-2xl p-6 shadow-sm border border-white/20 dark:border-white/5 hover:border-primary/40 dark:hover:border-[#adc6ff]/40 transition-colors cursor-pointer group"
                >
                  <div className="flex justify-between items-start mb-4">
                    <span className="bg-surface-container dark:bg-slate-800 text-on-surface-variant dark:text-[#c2c6d6] text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                      Public / Read-Only
                    </span>
                    <span className="text-label-caps text-outline dark:text-[#8c909f] text-[10px]">POL-AUTO-771</span>
                  </div>
                  <h4 className="font-bold text-on-surface dark:text-[#dfe2f1] mb-2 group-hover:text-primary dark:group-hover:text-[#adc6ff] transition-colors">
                    Executive Fleet Protection
                  </h4>
                  <p className="text-on-surface-variant dark:text-[#c2c6d6] text-body-sm mb-4">
                    Premium liability and collision coverage for high-value corporate assets.
                  </p>
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/20 dark:border-white/5">
                    <div>
                      <span className="text-[10px] font-label-caps text-outline dark:text-[#8c909f] uppercase">Vehicle Type</span>
                      <p className="text-body-sm font-medium">4-wheeler</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-label-caps text-outline dark:text-[#8c909f] uppercase">Eligible Limits</span>
                      <p className="text-body-sm font-medium">$500k / Unit</p>
                    </div>
                  </div>
                </div>

                {/* Policy Card 3 */}
                <div 
                  onClick={() => handleDrawerOpen('company_policy', {
                    id: 'POL-LIFE-229',
                    title: 'Legacy Wealth Assurance',
                    description: 'Structured life insurance with integrated estate planning and tax-efficient distribution.',
                    status: 'Tier 1 Beneficiary',
                    vehicleType: 'N/A'
                  })}
                  className="bg-white/40 dark:bg-[#1c1f2a]/40 backdrop-blur-xl rounded-2xl p-6 shadow-sm border border-white/20 dark:border-white/5 hover:border-primary/40 dark:hover:border-[#adc6ff]/40 transition-colors cursor-pointer group"
                >
                  <div className="flex justify-between items-start mb-4">
                    <span className="bg-surface-container dark:bg-slate-800 text-on-surface-variant dark:text-[#c2c6d6] text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                      Public / Read-Only
                    </span>
                    <span className="text-label-caps text-outline dark:text-[#8c909f] text-[10px]">POL-LIFE-229</span>
                  </div>
                  <h4 className="font-bold text-on-surface dark:text-[#dfe2f1] mb-2 group-hover:text-primary dark:group-hover:text-[#adc6ff] transition-colors">
                    Legacy Wealth Assurance
                  </h4>
                  <p className="text-on-surface-variant dark:text-[#c2c6d6] text-body-sm mb-4">
                    Structured life insurance with integrated estate planning and tax-efficient distribution.
                  </p>
                  <div className="pt-4 border-t border-white/20 dark:border-white/5">
                    <span className="text-[10px] font-label-caps text-outline dark:text-[#8c909f] uppercase">Coverage Status</span>
                    <p className="text-body-sm font-medium">Tier 1 Beneficiary</p>
                  </div>
                </div>

                {/* Policy Card 4 */}
                <div 
                  onClick={() => handleDrawerOpen('company_policy', {
                    id: 'POL-MOTO-115',
                    title: 'Urban Mobility Guard',
                    description: 'Specialized coverage for light electric vehicles and personal transport units.',
                    status: '$50k / Unit',
                    vehicleType: '2-wheeler / EV'
                  })}
                  className="bg-white/40 dark:bg-[#1c1f2a]/40 backdrop-blur-xl rounded-2xl p-6 shadow-sm border border-white/20 dark:border-white/5 hover:border-primary/40 dark:hover:border-[#adc6ff]/40 transition-colors cursor-pointer group"
                >
                  <div className="flex justify-between items-start mb-4">
                    <span className="bg-surface-container dark:bg-slate-800 text-on-surface-variant dark:text-[#c2c6d6] text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                      Public / Read-Only
                    </span>
                    <span className="text-label-caps text-outline dark:text-[#8c909f] text-[10px]">POL-MOTO-115</span>
                  </div>
                  <h4 className="font-bold text-on-surface dark:text-[#dfe2f1] mb-2 group-hover:text-primary dark:group-hover:text-[#adc6ff] transition-colors">
                    Urban Mobility Guard
                  </h4>
                  <p className="text-on-surface-variant dark:text-[#c2c6d6] text-body-sm mb-4">
                    Specialized coverage for light electric vehicles and personal transport units.
                  </p>
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/20 dark:border-white/5">
                    <div>
                      <span className="text-[10px] font-label-caps text-outline dark:text-[#8c909f] uppercase">Vehicle Type</span>
                      <p className="text-body-sm font-medium">2-wheeler / EV</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-label-caps text-outline dark:text-[#8c909f] uppercase">Eligible Limits</span>
                      <p className="text-body-sm font-medium">$50k / Unit</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Applications Timeline */}
          <div className="lg:col-span-1">
            <div className="glass-card p-8 rounded-[32px] h-full">
              <h3 className="font-headline-lg text-headline-lg mb-8 flex items-center gap-2 text-on-surface dark:text-[#dfe2f1]">
                <span className="material-symbols-outlined text-primary dark:text-[#adc6ff]">history</span>
                Application
              </h3>
              {application ? (
                <div className="relative pl-8 space-y-12 before:content-[''] before:absolute before:left-[11px] before:top-0 before:bottom-0 before:w-px before:bg-outline-variant/30 dark:before:bg-white/10">
                  <div
                    onClick={() => handleDrawerOpen('application', {
                      id: application.application_id,
                      title: application.status_code || 'Insurance Application',
                      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                      status: application.status,
                      statusColor: getApplicationStatusClass(application.status),
                      description: application.status === 'Denied' || application.status === 'Rejected'
                        ? 'Application was rejected during automated underwriting review.'
                        : application.status === 'Approved'
                        ? 'Application has been approved and policy is active.'
                        : 'Automated risk assessment in progress.',
                      isDenied: application.status === 'Denied' || application.status === 'Rejected',
                      denialTags,
                    })}
                    className="relative cursor-pointer group"
                  >
                    <div className={`absolute -left-[28px] top-1 w-6 h-6 rounded-full flex items-center justify-center text-white ring-4 ring-white dark:ring-[#1c1f2a] shadow-lg group-hover:scale-110 transition-transform ${
                      application.status === 'Approved' ? 'bg-emerald-500' :
                      application.status === 'Denied' || application.status === 'Rejected' ? 'bg-error' :
                      'bg-primary dark:bg-primary-container'
                    }`}>
                      <span className="material-symbols-outlined text-sm">
                        {application.status === 'Approved' ? 'check_circle' :
                         application.status === 'Denied' || application.status === 'Rejected' ? 'cancel' :
                         'schedule'}
                      </span>
                    </div>
                    <div>
                      <span className="text-label-caps text-outline dark:text-[#8c909f] block mb-1">{application.application_id}</span>
                      <h5 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface dark:text-[#dfe2f1] group-hover:text-primary dark:group-hover:text-[#adc6ff] transition-colors font-semibold">
                        {application.status_code || 'Insurance Application'}
                      </h5>
                      <div className="mt-2 mb-3">
                        <span className={`text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-wider ${getApplicationStatusClass(application.status)}`}>
                          {application.status}
                        </span>
                      </div>
                      {denialTags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-3">
                          {denialTags.map((tag) => (
                            <span key={tag} className="text-[10px] font-label-caps bg-error/5 text-error border border-error/20 px-2 py-1 rounded">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center text-on-surface-variant dark:text-[#c2c6d6] py-8">
                  <span className="material-symbols-outlined text-4xl mb-3 block text-outline">inbox</span>
                  <p>No applications on record.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-8 px-gutter flex flex-col md:flex-row justify-between items-center max-w-[1600px] mx-auto border-t border-slate-200/50 dark:border-white/10 mt-12 bg-slate-100/10 dark:bg-slate-900/10 rounded-[32px] mb-12 md:ml-64 relative z-10">
        <div className="flex flex-col items-center md:items-start">
          <span className="font-display-lg text-label-md font-black text-on-surface dark:text-[#dfe2f1]">Aetheris FinTech</span>
          <p className="text-on-surface-variant dark:text-[#c2c6d6] text-label-sm mt-1">© 2024 Aetheris FinTech. All rights reserved.</p>
        </div>
        <div className="flex gap-8 mt-6 md:mt-0">
          <a className="text-on-surface-variant dark:text-[#c2c6d6] hover:text-primary dark:hover:text-[#adc6ff] transition-colors text-label-sm" href="#privacy">Privacy Policy</a>
          <a className="text-on-surface-variant dark:text-[#c2c6d6] hover:text-primary dark:hover:text-[#adc6ff] transition-colors text-label-sm" href="#terms">Terms of Service</a>
          <a className="text-on-surface-variant dark:text-[#c2c6d6] hover:text-primary dark:hover:text-[#adc6ff] transition-colors text-label-sm" href="#api">API Documentation</a>
        </div>
      </footer>

      {/* Floating Assistant Button */}
      <button 
        onClick={toggleChatbot}
        className="fixed bottom-8 right-8 w-20 h-20 bg-primary dark:bg-primary-container text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all z-[60] animate-float"
        id="catbot-fab"
        title="Ask Owl Assistant"
      >
        <img 
          alt="Assistant Owl" 
          className="w-full h-full object-cover rounded-full border border-primary/20"
          src="/assets/owl-avatar.png"
        />
      </button>

      {/* Owl Assistant Chat Panel Modal */}
      {isChatbotOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 animate-fade-in">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={toggleChatbot}></div>
          <div className="relative w-full max-w-4xl h-[680px] bg-[#121620] backdrop-blur-xl rounded-2xl flex flex-col shadow-2xl shadow-indigo-500/10 overflow-hidden border border-gray-800">
            {/* Chatbot Header */}
            <div className="p-6 border-b border-gray-800 flex justify-between items-center bg-black/10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 flex items-center justify-center">
                  <img src="/assets/owl-avatar.png" className="w-12 h-12 rounded-2xl object-cover" alt="Owl Avatar" />
                </div>
                <div>
                  <h3 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface dark:text-[#dfe2f1] font-semibold">
                    Polici Owl Assistant
                  </h3>
                  <p className="text-body-sm text-on-surface-variant dark:text-[#c2c6d6] flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]"></span> Online
                  </p>
                </div>
              </div>
              <button 
                className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors material-symbols-outlined"
                onClick={toggleChatbot}
              >
                close
              </button>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar space-y-6">
              {chatMessages.map((msg) => (
                <div key={msg.id} className={`flex gap-4 ${msg.sender === 'user' ? 'justify-end' : ''}`}>
                  {msg.sender === 'owl' && (
                    <img src="/assets/owl-avatar.png" className="w-8 h-8 rounded-full object-cover mt-1 shrink-0" alt="Owl Assistant" />
                  )}
                  <div className={`p-4 rounded-2xl max-w-[80%] ${
                    msg.sender === 'user'
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md'
                      : 'bg-slate-800/80 border border-slate-700/50 text-slate-100'
                  }`}>
                    {msg.status && (
                      <p className="text-xs text-on-surface-variant/80 dark:text-[#c2c6d6]/80 italic mb-1 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px] animate-spin">sync</span>
                        {msg.status}
                      </p>
                    )}
                    {msg.text && (
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                    )}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {/* Chat Input */}
            <form onSubmit={handleSendChatMessage} className="p-6 border-t border-slate-200/50 dark:border-white/10 bg-white/20 dark:bg-black/10">
              <div className="flex gap-4 bg-white/60 dark:bg-[#1c1f2a]/40 backdrop-blur-xl p-2 rounded-2xl border border-slate-200/50 dark:border-white/5">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask anything about your policy, coverage, or application status..."
                  className="flex-1 bg-transparent border-none focus:ring-0 px-4 text-on-surface dark:text-[#dfe2f1] placeholder:text-outline/60 dark:placeholder:text-[#8c909f]/60"
                  disabled={isChatLoading}
                />
                <button
                  type="submit"
                  disabled={isChatLoading || !chatInput.trim()}
                  className="bg-primary dark:bg-primary-container text-white dark:text-[#00285d] p-3 rounded-xl hover:scale-105 transition-transform flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  <span className="material-symbols-outlined">{isChatLoading ? 'hourglass_empty' : 'send'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Unified Detail Drawer */}
      <div 
        className={`fixed inset-0 z-[110] transition-opacity duration-300 ${
          activeDrawer.isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Backdrop */}
        <div 
          className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" 
          onClick={handleDrawerClose}
        ></div>

        {/* Drawer Panel */}
        <div 
          className={`absolute right-0 top-0 h-full w-full max-w-2xl bg-white/90 dark:bg-[#0b0f19]/95 backdrop-blur-2xl border-l border-slate-200/50 dark:border-white/10 shadow-2xl flex flex-col transform transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            activeDrawer.isOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {activeDrawer.isOpen && activeDrawer.data && (
            <>
              {/* Drawer Header */}
              <div className="p-8 border-b border-slate-200/50 dark:border-white/10 flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-label-caps text-primary dark:text-[#adc6ff]" id="drawer-subtitle">
                      {activeDrawer.data.id}
                    </span>
                    {activeDrawer.type === 'company_policy' && (
                      <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-bold">
                        <span className="material-symbols-outlined text-[10px]">lock</span>
                        Read-Only
                      </div>
                    )}
                  </div>
                  <h2 className="font-headline-xl text-headline-lg text-on-surface dark:text-[#dfe2f1] font-bold">
                    {activeDrawer.data.title}
                  </h2>
                </div>
                <button 
                  className="p-2 hover:bg-black/5 dark:hover:bg-white/20 rounded-full transition-colors material-symbols-outlined text-on-surface-variant dark:text-[#c2c6d6]"
                  onClick={handleDrawerClose}
                >
                  close
                </button>
              </div>

              {/* Drawer Content */}
              <div className="flex-1 overflow-y-auto p-8 custom-scrollbar bg-white/40 dark:bg-transparent">
                {activeDrawer.type === 'policy' && (
                  <div className="grid grid-cols-1 gap-10">
                    <div className="space-y-4">
                      <h3 className="font-label-caps text-outline dark:text-[#8c909f] uppercase tracking-wider text-xs font-semibold">
                        Coverage Details
                      </h3>
                      <p className="text-on-surface-variant dark:text-[#c2c6d6] font-body-md leading-relaxed">
                        {activeDrawer.data.coverage}
                      </p>
                      <ul className="list-disc pl-5 space-y-3 text-on-surface-variant dark:text-[#c2c6d6]">
                        <li>Inpatient & Outpatient Care</li>
                        <li>Global Support Network</li>
                        <li>Automatic Renewals</li>
                      </ul>
                    </div>

                    <div className="space-y-4">
                      <h3 className="font-label-caps text-outline dark:text-[#8c909f] uppercase tracking-wider text-xs font-semibold">
                        Insured Asset
                      </h3>
                      <div className="bg-white/40 dark:bg-[#1c1f2a]/40 p-6 rounded-2xl border border-slate-200/50 dark:border-white/5 shadow-sm">
                        <div className="flex items-center gap-3 mb-6">
                          <span className="material-symbols-outlined text-primary dark:text-[#adc6ff]">inventory_2</span>
                          <span className="font-bold text-on-surface dark:text-[#dfe2f1]">Asset Record</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <span className="text-[10px] font-label-caps text-outline dark:text-[#8c909f] block mb-1">NAME</span>
                            <span className="text-sm font-medium text-on-surface dark:text-[#dfe2f1]">{activeDrawer.data.asset}</span>
                          </div>
                          <div>
                            <span className="text-[10px] font-label-caps text-outline dark:text-[#8c909f] block mb-1">TYPE</span>
                            <span className="text-sm font-medium text-on-surface dark:text-[#dfe2f1]">{activeDrawer.data.assetType}</span>
                          </div>
                          <div className="md:col-span-2">
                            <span className="text-[10px] font-label-caps text-outline dark:text-[#8c909f] block mb-1">UID / REGISTRATION</span>
                            <span className="text-sm font-medium text-on-surface dark:text-[#dfe2f1] font-mono">{activeDrawer.data.registration}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeDrawer.type === 'company_policy' && (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="font-label-caps text-outline dark:text-[#8c909f] uppercase tracking-wider text-xs font-semibold">
                        Policy Description
                      </h3>
                      <p className="text-on-surface-variant dark:text-[#c2c6d6] font-body-md leading-relaxed">
                        {activeDrawer.data.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="glass-panel p-5 rounded-xl">
                        <div className="text-[10px] font-label-caps text-secondary dark:text-[#c2c6d6] mb-1 uppercase tracking-wider">
                          Vehicle Eligibility
                        </div>
                        <div className="text-sm font-medium text-on-surface dark:text-[#dfe2f1]">
                          {activeDrawer.data.vehicleType}
                        </div>
                      </div>
                      <div className="glass-panel p-5 rounded-xl">
                        <div className="text-[10px] font-label-caps text-secondary dark:text-[#c2c6d6] mb-1 uppercase tracking-wider">
                          Status Limit
                        </div>
                        <div className="text-sm font-medium text-on-surface dark:text-[#dfe2f1]">
                          {activeDrawer.data.status}
                        </div>
                      </div>
                    </div>

                    <div className="p-6 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-white/5 rounded-2xl space-y-3">
                      <h4 className="text-sm font-bold flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary dark:text-[#adc6ff]">info</span>
                        Regulatory Guidelines
                      </h4>
                      <p className="text-xs text-on-surface-variant dark:text-[#c2c6d6] leading-relaxed">
                        This is a public compliance standard archive document. It is read-only and audited by central governance structures. For coverage adjustments, contact your institutional policy account manager.
                      </p>
                    </div>
                  </div>
                )}

                {activeDrawer.type === 'application' && (
                  <div className="space-y-10">
                    <div>
                      <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase bg-slate-100 dark:bg-slate-800 text-on-surface dark:text-[#dfe2f1] mb-6">
                        {activeDrawer.data.status}
                      </span>
                      <p className="text-on-surface-variant dark:text-[#c2c6d6] font-body-md leading-relaxed">
                        {activeDrawer.data.description}
                      </p>
                    </div>

                    {activeDrawer.data.isDenied && (
                      <div className="p-6 bg-error/5 dark:bg-red-950/20 border border-error/20 dark:border-red-800/30 rounded-2xl">
                        <h4 className="text-error dark:text-red-400 font-bold mb-3 flex items-center gap-2">
                          <span className="material-symbols-outlined">report</span> Denial Inspector
                        </h4>
                        <p className="text-sm text-on-surface-variant dark:text-[#c2c6d6] mb-4">
                          Underwriting rejected due to the following flagged triggers during automated AI assessment:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {activeDrawer.data.denialTags.map((tag) => (
                            <span key={tag} className="bg-error dark:bg-red-800 text-white text-[10px] px-2.5 py-1 rounded-md font-bold">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="relative pl-6 border-l border-outline-variant/30 dark:border-white/10 space-y-10">
                      <div className="relative">
                        <div className="absolute -left-[31px] top-1 w-2.5 h-2.5 rounded-full bg-primary dark:bg-[#adc6ff] ring-4 ring-white dark:ring-[#0b0f19]"></div>
                        <span className="text-xs text-outline dark:text-[#8c909f] font-medium block mb-1">APPLICATION CREATED</span>
                        <p className="text-sm font-semibold">{activeDrawer.data.date}</p>
                      </div>
                      <div className="relative">
                        <div className="absolute -left-[31px] top-1 w-2.5 h-2.5 rounded-full bg-primary dark:bg-[#adc6ff] ring-4 ring-white dark:ring-[#0b0f19]"></div>
                        <span className="text-xs text-outline dark:text-[#8c909f] font-medium block mb-1">NODE ROUTING INDEXED</span>
                        <p className="text-sm font-semibold">Underwriter Node 01 Sync</p>
                      </div>
                      <div className="relative">
                        <div className={`absolute -left-[31px] top-1 w-2.5 h-2.5 rounded-full ring-4 ring-white dark:ring-[#0b0f19] ${
                          activeDrawer.data.isDenied ? 'bg-error' : 'bg-emerald-500'
                        }`}></div>
                        <span className="text-xs text-outline dark:text-[#8c909f] font-medium block mb-1">DECISION FINALIZED</span>
                        <p className="text-sm font-semibold">
                          {activeDrawer.data.isDenied ? 'Rejected on Nov 21, 2024' : 'Completed Successfully'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Drawer Footer */}
              <div className="p-8 border-t border-slate-200/50 dark:border-white/10 bg-slate-50/50 dark:bg-black/10 flex flex-col gap-3">
                <button 
                  onClick={() => alert('Downloading official encrypted PDF policy payload...')}
                  className="w-full bg-primary dark:bg-primary-container text-on-primary dark:text-[#00285d] py-4 rounded-2xl font-bold hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined">download</span> Download Documentation
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ClientDashboard;
