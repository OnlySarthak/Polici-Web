import React from 'react';

const mockUsers = [
  {
    name: "Alex Riveira",
    email: "alex.void@polici.in",
    role: "client",
    badge: "Void Slate",
    badgeColor: "bg-gray-500/10 text-gray-400 border-gray-500/20",
    desc: "Tests empty UI layout. Has 0 active policies or applications.",
    path: "UI Zero-State Check"
  },
  {
    name: "Rahul Sharma",
    email: "rahul.denied@polici.in",
    role: "client",
    badge: "Basic Denial",
    badgeColor: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    desc: "Straight rejection case. Denied due to underage rider rules.",
    path: "SQL Baseline Rules"
  },
  {
    name: "Priya Patel",
    email: "priya.mixed@polici.in",
    role: "client",
    badge: "Mixed Fleet",
    badgeColor: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    desc: "Dual states: 1 Bike application rejected + 1 Car policy active.",
    path: "Multi-Status Rendering"
  },
  {
    name: "Amit Verma",
    email: "amit.sql@polici.in",
    role: "client",
    badge: "SQL Mismatch",
    badgeColor: "bg-red-500/10 text-red-400 border-red-500/20",
    desc: "Filing a medical surgery claim against a car policy.",
    path: "Relational Check (SQL)"
  },
  {
    name: "Karan Malhotra",
    email: "karan.rag@polici.in",
    role: "client",
    badge: "Excluded Peril",
    badgeColor: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    desc: "Claim rejected because track racing is banned in PDF fine print.",
    path: "Unstructured Check (RAG)"
  },
  {
    name: "Sneha Rao",
    email: "sneha.math@polici.in",
    role: "client",
    badge: "Aggregation Cap",
    badgeColor: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    desc: "Claim exceeds the total dynamic ₹50,000 accessory limit cap.",
    path: "SQL + RAG (Math)"
  },
  {
    name: "Vikram Singh",
    email: "vikram.time@polici.in",
    role: "client",
    badge: "Policy Lapsed",
    badgeColor: "bg-pink-500/10 text-pink-400 border-pink-500/20",
    desc: "Temporal check rejection. Incident dated 90 days after expiration.",
    path: "Metadata & Timestamps"
  },
  {
    name: "Ananya Iyer",
    email: "ananya.pass@polici.in",
    role: "client",
    badge: "Perfect Approval",
    badgeColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    desc: "Pristine approval path. Access to standard comprehensive health coverage.",
    path: "Happy Approval Path"
  }
];

export default function MockLoginSelector({ onLoginSuccess }) {
  
  const handleQuickLogin = (user) => {
    console.log(`🔐 Logging in as ${user.name} (${user.role})...`);
    if (onLoginSuccess) {
      onLoginSuccess({
        email: user.email,
        name: user.name,
        role: user.role
      });
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto p-6 bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-800 shadow-2xl mt-12">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          🦉 <span>Polici Owl Testing Suite</span>
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Click any profile card below to immediately bypass credentials and test specific LangGraph & database edge cases.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {mockUsers.map((user, index) => (
          <button
            key={index}
            onClick={() => handleQuickLogin(user)}
            className="group relative flex flex-col justify-between text-left p-4 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 hover:bg-slate-900/50 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-slate-700 active:scale-[0.98]"
          >
            {/* Upper Info Stack */}
            <div className="w-full">
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${user.badgeColor}`}>
                  {user.badge}
                </span>
                <span className="text-[10px] text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800 font-mono">
                  {user.role}
                </span>
              </div>
              
              <h3 className="font-semibold text-slate-200 group-hover:text-white transition-colors">
                {user.name}
              </h3>
              
              <p className="text-[11px] text-slate-500 font-mono truncate mt-0.5">
                {user.email}
              </p>
              
              <p className="text-xs text-slate-400 mt-3 line-clamp-2 min-h-[32px]">
                {user.desc}
              </p>
            </div>

            {/* Downward target pipeline hint */}
            <div className="w-full mt-4 pt-2 border-t border-slate-850 flex items-center justify-between text-[11px]">
              <span className="text-slate-500 font-medium">Tests Path:</span>
              <span className="text-slate-300 font-mono bg-slate-900 px-1 rounded text-right truncate max-w-[130px]">
                {user.path}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
