"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';
import { 
  LayoutDashboard, 
  Link as LinkIcon, 
  Users, 
  LogOut, 
  Copy, 
  Award, 
  TrendingUp, 
  Clock, 
  CreditCard,
  Zap,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  RefreshCw,
  Wallet
} from 'lucide-react';

export default function AgencyDashboard() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Tabs and forms state
  const [activeTab, setActiveTab] = useState('overview');
  const [isGenerating, setIsGenerating] = useState(false);
  const [expiresInHours, setExpiresInHours] = useState('24'); // default 24h
  const [copiedLink, setCopiedLink] = useState(null);

  // Bulk Buy and Distribute sparks state
  const [bulkSparkAmount, setBulkSparkAmount] = useState(500);
  const [distributeAmounts, setDistributeAmounts] = useState({});
  const [isDistributing, setIsDistributing] = useState(false);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const userStr = localStorage.getItem('user');
      if (!token || !userStr) {
        router.push('/login');
        return;
      }
      
      const user = JSON.parse(userStr);
      if (user.role === 'USER') {
        router.push('/dashboard/user');
        return;
      } else if (user.role === 'SUPERADMIN') {
        router.push('/dashboard/superadmin');
        return;
      }

      const dashboardData = await fetchApi('/agency/dashboard');
      setData(dashboardData);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        router.push('/login');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/login');
  };

  const getBaseUrl = () => {
    if (typeof window !== 'undefined') {
      if (window.location.hostname === 'localhost') {
        return 'https://vid-transformer.vercel.app';
      }
      return window.location.origin;
    }
    return 'https://vid-transformer.vercel.app';
  };

  const copyToClipboard = (text, id) => {
    const link = `${getBaseUrl()}/register?ref=${text}`;
    navigator.clipboard.writeText(link);
    setCopiedLink(id || text);
    setTimeout(() => setCopiedLink(null), 2000);
  };

  const handleGenerateLink = async () => {
    setIsGenerating(true);
    try {
      await fetchApi('/agency/generate-link', {
        method: 'POST',
        body: JSON.stringify({ expiresInHours })
      });
      await fetchData();
    } catch (err) {
      alert(err.message || 'Failed to generate link');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleBuyBulkSparks = async () => {
    const amountToBuy = parseInt(bulkSparkAmount) || 0;
    if (amountToBuy < 500) {
      alert("Minimum bulk purchase is 500 sparks.");
      setBulkSparkAmount(500);
      return;
    }

    setLoading(true);
    try {
      const responseData = await fetchApi('/payments/agency-spark-order', { 
        method: 'POST',
        body: JSON.stringify({ amount: amountToBuy })
      });
      
      const options = {
        key: "rzp_test_TLInG4bP0tyHXW", 
        amount: responseData.amount,
        currency: responseData.currency,
        name: "Agency Bulk Sparks ⚡",
        description: `Purchase ${bulkSparkAmount} Sparks ⚡ at 20% Discount`,
        order_id: responseData.orderId,
        handler: async function (response) {
          alert(`Bulk Spark Purchase Successful!`);
          await fetchData();
        },
        prefill: {
          name: data?.agencyName,
        },
        theme: {
          color: "#2563EB", 
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      alert("Error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDistribute = async (userId) => {
    const amount = parseInt(distributeAmounts[userId] || 0);
    if (!amount || amount <= 0) {
      alert('Please enter a valid amount to distribute.');
      return;
    }
    
    setIsDistributing(true);
    try {
      await fetchApi('/agency/distribute-sparks', {
        method: 'POST',
        body: JSON.stringify({ userId, amount })
      });
      alert(`Successfully distributed ${amount} sparks!`);
      setDistributeAmounts(prev => ({ ...prev, [userId]: '' }));
      await fetchData();
    } catch (err) {
      alert(err.message || 'Failed to distribute sparks');
    } finally {
      setIsDistributing(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-sm text-slate-500 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-red-100 text-center max-w-sm">
          <div className="w-12 h-12 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-3">
            <Zap className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">Something went wrong</h2>
          <p className="text-sm text-slate-500 mb-5">{error}</p>
          <button onClick={fetchData} className="bg-slate-900 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="h-[100dvh] w-full bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 p-2 md:p-4 lg:p-5 overflow-hidden flex items-center justify-center font-sans selection:bg-blue-200 selection:text-blue-900">
      <div className="flex flex-col md:flex-row w-full h-full max-w-[1920px] bg-[#f8fafc] rounded-[2rem] shadow-2xl shadow-blue-900/10 border border-white/60 overflow-hidden relative transform-gpu">
        
        {/* Sidebar / Top Nav on Mobile */}
        <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-slate-200/60 flex flex-col justify-between flex-shrink-0 relative z-20 h-auto md:h-full">
        <div className="p-4 md:p-5">
          <div className="flex items-center justify-between mb-4 md:mb-8">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg font-extrabold text-slate-900 tracking-tight leading-none truncate">{data.agencyName}</h1>
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Agency Portal</p>
              </div>
            </div>
            
            {/* Mobile Logout Icon */}
            <button 
              onClick={handleLogout} 
              className="md:hidden p-2 bg-slate-50 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors shrink-0 border border-slate-200/50"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
          
          <nav className="flex flex-row md:flex-col gap-2 overflow-x-auto pb-1 md:pb-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {[
              { id: 'overview', label: 'Overview', icon: LayoutDashboard },
              { id: 'links', label: 'Invite Links', icon: LinkIcon },
              { id: 'employees', label: 'Team Members', icon: Users },
            ].map((tab) => (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-auto md:w-full shrink-0 flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 group ${
                  activeTab === tab.id 
                    ? 'bg-blue-50 text-blue-700 shadow-sm shadow-blue-100/50' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <tab.icon className={`w-4 h-4 transition-colors ${activeTab === tab.id ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
                {tab.label}
                {activeTab === tab.id && (
                  <ChevronRight className="w-3 h-3 ml-auto text-blue-400 hidden md:block" />
                )}
              </button>
            ))}
          </nav>
        </div>
        
        <div className="p-5 hidden md:block">
          <button 
            onClick={handleLogout} 
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-500 hover:text-red-600 hover:bg-red-50 transition-all duration-200 group"
          >
            <LogOut className="w-4 h-4 text-slate-400 group-hover:text-red-500" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-5 md:p-6 lg:p-8 overflow-y-auto relative h-full [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] transform-gpu [contain:content] will-change-scroll scroll-smooth">
        {/* Subtle background decoration */}
        <div className="absolute top-0 left-0 w-full h-72 bg-gradient-to-b from-blue-50/50 to-transparent pointer-events-none -z-10"></div>
        
        {/* TAB 1: OVERVIEW & ANALYTICS */}
        {activeTab === 'overview' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 w-full max-w-[1400px] mx-auto">
            
            <header className="mb-6">
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Dashboard Overview</h2>
              <p className="text-sm text-slate-500 mt-0.5">Track your team's usage and your commission earnings.</p>
            </header>

            <div className="flex flex-col xl:flex-row gap-6 items-start">
              
              {/* Main Content Column */}
              <div className="flex-1 w-full min-w-0 space-y-6">

                {/* COMPANY WALLET & BULK BUY */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/60 flex flex-col md:flex-row items-center justify-between gap-6 hover:shadow-md transition-shadow duration-300">
                  <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-5 shadow-sm flex items-center gap-5 w-full md:w-auto md:min-w-[280px]">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center shrink-0">
                      <Wallet className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-blue-600 text-[10px] font-bold tracking-widest uppercase mb-1">Company Wallet</p>
                      <p className="text-3xl font-black text-slate-800">{data.sparkBalance} <span className="text-sm font-medium text-slate-500">Sparks ⚡</span></p>
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col md:items-end w-full">
                    <p className="text-slate-500 text-xs max-w-sm md:text-right mb-4">
                      Buy sparks in bulk at a 20% discount (Minimum 500 sparks). Normal price is ₹20/token, your price is ₹16/token.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto justify-end">
                      <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg overflow-hidden">
                        <span className="px-3 text-xs text-slate-500 font-medium">Sparks ⚡</span>
                        <select 
                          value={bulkSparkAmount}
                          onChange={(e) => setBulkSparkAmount(Number(e.target.value))}
                          className="w-24 px-2 py-2.5 text-sm font-bold text-slate-900 focus:outline-none bg-white border-l border-slate-200 cursor-pointer"
                        >
                          <option value="500">500</option>
                          <option value="1000">1,000</option>
                          <option value="2000">2,000</option>
                          <option value="5000">5,000</option>
                          <option value="10000">10,000</option>
                        </select>
                      </div>
                      <button 
                        onClick={handleBuyBulkSparks}
                        className="w-full sm:w-auto px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold transition-all shadow-sm whitespace-nowrap"
                      >
                        Buy for ₹{(Math.max(500, bulkSparkAmount || 0) * 16).toLocaleString()}
                      </button>
                    </div>
                  </div>
                </div>
                
                {/* GAMIFICATION & TIER PROGRESS */}
                <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200/60 relative overflow-hidden group hover:shadow-md transition-shadow duration-300">
                  <div className="absolute top-0 right-0 -mr-16 -mt-16 w-48 h-48 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-full blur-2xl opacity-50 group-hover:opacity-70 transition-opacity"></div>
                  
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 relative z-10 gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl flex items-center justify-center shadow-md shadow-orange-500/20 text-white">
                        <Award className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-slate-500 font-bold tracking-wider text-[10px] uppercase mb-0.5">Current Tier</h3>
                        <div className="text-xl font-black text-slate-900 tracking-tight">
                          {data.commissionTier}
                        </div>
                      </div>
                    </div>
                    <div className="md:text-right bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-100/50">
                      <p className="text-emerald-700 text-[10px] font-bold uppercase tracking-wider mb-0.5">Total Commission</p>
                      <p className="text-lg font-black text-emerald-600">₹{data.revenueBalance.toLocaleString()}</p>
                    </div>
                  </div>

                  {data.nextTierThreshold ? (
                    <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-4 relative z-10">
                      <div className="flex justify-between items-end mb-2">
                        <div>
                          <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Team Sales Progress</p>
                          <div className="flex items-baseline gap-1.5">
                            <p className="text-base font-bold text-slate-900">₹{(data.totalSparkPurchases || data.totalTokenPurchases || 0).toLocaleString()}</p>
                            <span className="text-xs font-medium text-slate-400">/ ₹{(data.nextTierThreshold || 0).toLocaleString()}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-blue-600 font-bold text-xs bg-blue-50 px-2.5 py-1 rounded-full border border-blue-100/50">
                            ₹{((data.nextTierThreshold || 0) - (data.totalSparkPurchases || data.totalTokenPurchases || 0)).toLocaleString()} to {data.nextTierName}
                          </p>
                        </div>
                      </div>
                      <div className="w-full bg-slate-200/70 rounded-full h-2 mb-2.5 overflow-hidden shadow-inner">
                        <div 
                          className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full rounded-full transition-all duration-1000 ease-out relative" 
                          style={{ width: `${Math.max(2, Math.min(100, ((data.totalSparkPurchases || data.totalTokenPurchases || 0) / (data.nextTierThreshold || 1)) * 100))}%` }}
                        >
                          <div className="absolute top-0 right-0 bottom-0 left-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.2)_50%,transparent_75%,transparent_100%)] bg-[length:15px_15px] animate-[shimmer_2s_linear_infinite]"></div>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500 font-medium">Unlock higher commissions automatically from team purchases.</p>
                    </div>
                  ) : (
                    <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-100/50 rounded-xl p-5 text-center relative z-10 flex flex-col items-center">
                      <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm mb-2">
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      </div>
                      <p className="text-emerald-800 text-sm font-bold">You have reached the maximum Gold Tier!</p>
                      <p className="text-emerald-600 text-xs mt-0.5 font-medium">You are earning the highest possible commission.</p>
                    </div>
                  )}
                </div>

                {/* TEAM IMPACT ANALYTICS */}
                <div>
                  <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-slate-400" />
                    Your Team's Impact
                  </h3>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                    
                    {/* Sparks ⚡ Used */}
                    <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 group">
                      <div className="w-8 h-8 bg-slate-50 text-slate-600 rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 group-hover:bg-slate-100 transition-all">
                        <Zap className="w-4 h-4" />
                      </div>
                      <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase mb-0.5">Sparks ⚡ Used</p>
                      <p className="text-xl font-black text-slate-900 tracking-tight">{data.totalSparksUsed}</p>
                    </div>
                    
                    {/* Videos Generated */}
                    <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 group">
                      <div className="w-8 h-8 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 group-hover:bg-blue-100 transition-all">
                        <LayoutDashboard className="w-4 h-4" />
                      </div>
                      <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase mb-0.5">Videos Generated</p>
                      <p className="text-xl font-black text-slate-900 tracking-tight">{data.totalSparksUsed}</p>
                    </div>

                    {/* Time Saved */}
                    <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 group relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-16 h-16 bg-indigo-50 rounded-bl-full -mr-2 -mt-2 transition-transform group-hover:scale-110"></div>
                      <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 group-hover:bg-indigo-100 transition-all relative z-10">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div className="flex items-center gap-1.5 mb-0.5 relative z-10">
                        <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">Time Saved</p>
                      </div>
                      <p className="text-xl font-black text-slate-900 tracking-tight relative z-10">
                        {data.hoursSaved} <span className="text-sm font-bold text-slate-400">hrs</span>
                      </p>
                      <p className="text-[9px] text-slate-400 font-medium mt-1 relative z-10">*Avg 2 hrs per video</p>
                    </div>

                    {/* Value Saved */}
                    <div className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 group relative overflow-hidden">
                      <div className="absolute -right-4 -top-4 w-20 h-20 bg-white/10 rounded-full blur-xl group-hover:bg-white/20 transition-colors"></div>
                      <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 transition-all backdrop-blur-sm border border-white/10 relative z-10">
                        <Wallet className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex items-center gap-1.5 mb-0.5 relative z-10">
                        <p className="text-[10px] font-bold tracking-wider text-emerald-100 uppercase">Total Value Saved</p>
                      </div>
                      <p className="text-xl font-black text-white tracking-tight relative z-10">₹{(data.hoursSaved * 500).toLocaleString()}</p>
                      <p className="text-[9px] text-emerald-200 font-medium mt-1 relative z-10">*Calculated at ₹500/hr</p>
                    </div>

                  </div>
                </div>

                {/* Commission History */}
                <div className="bg-white border border-slate-200/60 rounded-2xl shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-slate-400" />
                      Commission History
                    </h2>
                  </div>
                  
                  {data.commissions && data.commissions.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[500px]">
                        <thead>
                          <tr className="bg-white border-b border-slate-100">
                            <th className="py-3 px-5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Date</th>
                            <th className="py-3 px-5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sparks ⚡</th>
                            <th className="py-3 px-5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Purchase Amount</th>
                            <th className="py-3 px-5 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-right">Commission Earned</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 bg-white">
                          {data.commissions.map((comm) => (
                            <tr key={comm._id} className="hover:bg-slate-50/80 transition-colors group">
                              <td className="py-3 px-5 text-xs text-slate-500 font-medium">{new Date(comm.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</td>
                              <td className="py-3 px-5 text-xs font-semibold text-slate-900">
                                <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] border border-slate-200/60">{comm.tokenAmount}</span>
                              </td>
                              <td className="py-3 px-5 text-xs text-slate-600 font-medium">₹{comm.purchaseAmount.toLocaleString()}</td>
                              <td className="py-3 px-5 text-xs font-bold text-emerald-600 text-right">
                                <span className="bg-emerald-50 text-emerald-700 px-2 py-1 rounded-md border border-emerald-100/50">+₹{comm.commissionAmount.toLocaleString()}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-8 text-center flex flex-col items-center justify-center">
                      <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mb-3 border border-slate-100">
                        <CreditCard className="w-6 h-6 text-slate-300" />
                      </div>
                      <h3 className="text-sm text-slate-900 font-bold mb-1">No commissions yet</h3>
                      <p className="text-xs text-slate-500 max-w-xs mx-auto">When your team members purchase sparks, your commissions will appear here.</p>
                    </div>
                  )}
                </div>

              </div>

              {/* Sidebar Column */}
              <div className="w-full xl:w-80 2xl:w-[22rem] shrink-0 space-y-6">
                
                {/* Team Member Usage Summary */}
                <div className="bg-white border border-slate-200/60 rounded-2xl shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Users className="w-4 h-4 text-slate-400" />
                      Team Member Usage
                    </h2>
                    <button onClick={() => setActiveTab('employees')} className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 transition-colors uppercase tracking-wider">
                      View All <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                  
                  {data.referredUsers && data.referredUsers.length > 0 ? (
                    <div className="divide-y divide-slate-50">
                      {data.referredUsers.slice(0, 7).map((user) => (
                        <div key={user.id} className="p-4 hover:bg-slate-50/80 transition-colors flex items-center justify-between group">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 text-slate-700 text-[11px] font-bold flex items-center justify-center border border-slate-300/50 uppercase shrink-0">
                              {user.name.charAt(0)}
                            </div>
                            <div className="min-w-0 pr-2">
                              <div className="text-xs font-bold text-slate-900 truncate">{user.name}</div>
                              <div className="text-[10px] font-medium text-slate-500 mt-0.5 truncate">{user.email}</div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                             <span className="bg-slate-50 text-slate-700 px-2 py-0.5 rounded text-[9px] font-bold border border-slate-200/60 uppercase tracking-wider flex justify-between w-20">
                               <span>Used:</span> <span>{user.sparksUsed}</span>
                             </span>
                             <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-[9px] font-bold border border-blue-100/50 uppercase tracking-wider flex justify-between w-20">
                               <span>Left:</span> <span>{user.sparkBalance}</span>
                             </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-center flex flex-col items-center justify-center">
                      <p className="text-xs text-slate-500">No team members yet.</p>
                    </div>
                  )}
                </div>

              </div>
            </div>
          </div>
        )}

        {/* TAB 2: INVITE LINKS */}
        {activeTab === 'links' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-3xl mx-auto">
            <header className="mb-6">
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Invite Links</h2>
              <p className="text-sm text-slate-500 mt-0.5">Manage your referral links to invite team members.</p>
            </header>
            
            <div className="bg-white border border-slate-200/60 rounded-2xl p-6 shadow-sm mb-6 relative overflow-hidden group hover:shadow-md transition-shadow">
              <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50 rounded-bl-full -mr-6 -mt-6 opacity-50"></div>
              
              <div className="relative z-10">
                <div className="flex items-center gap-2.5 mb-1.5">
                  <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
                    <LinkIcon className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">Permanent Referral Link</h3>
                </div>
                <p className="text-xs text-slate-500 mb-5 pl-10">This link never expires. Use it on your website or social media.</p>
                
                <div className="flex flex-col sm:flex-row items-center gap-3 bg-slate-50 border border-slate-200/80 w-full p-1.5 pl-3 rounded-xl shadow-inner">
                  <span className="font-mono text-[11px] sm:text-xs font-medium text-slate-700 truncate w-full select-all">{getBaseUrl()}/register?ref={data.referralCode}</span>
                  <button 
                    onClick={() => copyToClipboard(data.referralCode, 'perm')}
                    className="w-full sm:w-auto shrink-0 bg-slate-900 text-white hover:bg-slate-800 px-4 py-2 rounded-lg text-xs font-semibold transition-all shadow-sm flex items-center justify-center gap-1.5 group"
                  >
                    {copiedLink === 'perm' ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-300 group-hover:scale-110 transition-transform" />}
                    {copiedLink === 'perm' ? 'Copied!' : 'Copy Link'}
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200/60 rounded-2xl p-6 shadow-sm mb-6">
              <div className="flex items-center gap-2.5 mb-1.5">
                <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                  <Clock className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Temporary Invite Link</h3>
              </div>
              <p className="text-xs text-slate-500 mb-5 pl-10">Create a time-limited link for specific campaigns or temporary access.</p>
              
              <div className="flex flex-col sm:flex-row gap-3 pl-10">
                <div className="w-full sm:w-56 relative">
                  <select
                    value={expiresInHours}
                    onChange={(e) => setExpiresInHours(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all appearance-none cursor-pointer shadow-sm"
                  >
                    <option value="1">Expires in 1 Hour</option>
                    <option value="24">Expires in 24 Hours</option>
                    <option value="168">Expires in 7 Days</option>
                  </select>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 rotate-90 pointer-events-none" />
                </div>
                <button 
                  onClick={handleGenerateLink}
                  disabled={isGenerating}
                  className="w-full sm:w-auto px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-all shadow-sm shadow-blue-600/20 disabled:opacity-70 flex items-center justify-center gap-1.5"
                >
                  {isGenerating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                  {isGenerating ? 'Generating...' : 'Generate Link'}
                </button>
              </div>
            </div>

            {data.activeLinks && data.activeLinks.length > 0 && (
              <div className="mt-8">
                <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-500" />
                  Active Temporary Links
                </h3>
                <div className="grid gap-3">
                  {data.activeLinks.map(link => {
                    const expiresDate = new Date(link.expiresAt);
                    const isExpired = expiresDate < new Date();
                    
                    return (
                      <div key={link._id} className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 p-4 bg-white border ${isExpired ? 'border-red-100 bg-red-50/30' : 'border-slate-200/60 hover:shadow-md'} rounded-xl transition-all`}>
                         <div className="flex flex-col gap-1">
                           <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded text-sm border border-slate-200/50 inline-block w-max">{link.code}</span>
                           <span className={`text-[11px] font-medium flex items-center gap-1 ${isExpired ? 'text-red-500' : 'text-slate-500'}`}>
                             <Clock className="w-3 h-3" />
                             {isExpired ? 'Expired' : 'Expires'}: {expiresDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                           </span>
                         </div>
                         {!isExpired && (
                           <button 
                              onClick={() => copyToClipboard(link.code, link._id)}
                              className="w-full sm:w-auto flex items-center justify-center gap-1.5 text-slate-600 hover:text-slate-900 font-semibold text-xs px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-200/60 hover:bg-slate-100 transition-colors shrink-0 shadow-sm"
                            >
                              {copiedLink === link._id ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                              {copiedLink === link._id ? 'Copied' : 'Copy'}
                            </button>
                         )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: EMPLOYEES */}
        {activeTab === 'employees' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto">
             <header className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
               <div>
                 <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Team Members</h2>
                 <p className="text-sm text-slate-500 mt-0.5">Manage the employees who joined using your agency link.</p>
               </div>
               <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-2 flex items-center gap-3">
                 <Wallet className="w-5 h-5 text-blue-600" />
                 <div>
                   <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">Company Wallet</p>
                   <p className="text-sm font-black text-slate-900">{data.sparkBalance} Sparks ⚡</p>
                 </div>
               </div>
             </header>
             
             {data.referredUsers && data.referredUsers.length > 0 ? (
              <div className="bg-white border border-slate-200/60 rounded-2xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[550px]">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-100">
                        <th className="py-3 px-5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Member</th>
                        <th className="py-3 px-5 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center">Available Sparks ⚡</th>
                        <th className="py-3 px-5 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center">Sparks ⚡ Used</th>
                        <th className="py-3 px-5 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-right">Distribute Sparks ⚡</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {data.referredUsers.map((user) => (
                        <tr key={user.id} className="hover:bg-slate-50/50 transition-colors group">
                          <td className="py-3 px-5">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-700 text-sm font-bold flex items-center justify-center border border-blue-200/50 uppercase">
                                {user.name.charAt(0)}
                              </div>
                              <div>
                                <div className="text-sm font-bold text-slate-900">{user.name}</div>
                                <div className="text-xs text-slate-500">{user.email}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-5">
                            <div className="flex justify-center">
                              <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-md text-xs font-bold border border-blue-100/50">
                                {user.sparkBalance}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-5">
                            <div className="flex justify-center">
                              <span className="bg-slate-50 text-slate-700 px-2.5 py-1 rounded-md text-xs font-bold border border-slate-200/60">
                                {user.sparksUsed}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-5 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <input 
                                type="number"
                                min="1"
                                placeholder="Amt"
                                value={distributeAmounts[user.id] || ''}
                                onChange={(e) => setDistributeAmounts(prev => ({...prev, [user.id]: e.target.value}))}
                                className="w-16 bg-white border border-slate-200 rounded-md px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-sm transition-all"
                              />
                              <button 
                                onClick={() => handleDistribute(user.id)}
                                disabled={isDistributing}
                                className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md text-xs font-semibold transition-colors disabled:opacity-70 shadow-sm shadow-blue-600/20"
                              >
                                Distribute
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-slate-200/60 rounded-2xl p-12 text-center shadow-sm flex flex-col items-center">
                <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4 border border-blue-100 text-blue-500">
                  <Users className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-1.5">No team members yet</h3>
                <p className="text-xs text-slate-500 max-w-xs mb-5">Share your invite links to start growing your team and earning commissions.</p>
                <button 
                  onClick={() => setActiveTab('links')}
                  className="bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm shadow-blue-600/20"
                >
                  Get Invite Links
                </button>
              </div>
            )}
          </div>
        )}

      </main>
      </div>
    </div>
  );
}
