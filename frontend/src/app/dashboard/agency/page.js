"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

export default function AgencyDashboard() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Tabs and forms state
  const [activeTab, setActiveTab] = useState('overview');
  const [isGenerating, setIsGenerating] = useState(false);
  const [expiresInHours, setExpiresInHours] = useState('24'); // default 24h

  const [bulkTokenAmount, setBulkTokenAmount] = useState(500);

  // Distribute tokens state
  const [distributeAmounts, setDistributeAmounts] = useState({});
  const [isDistributing, setIsDistributing] = useState(false);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }
      const dashboardData = await fetchApi('/agency/dashboard');
      setData(dashboardData);
    } catch (err) {
      if (err.message.includes('401') || err.message.includes('403')) {
        router.push('/dashboard/user');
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

  const copyToClipboard = (text) => {
    const link = `${window.location.origin}/register?ref=${text}`;
    navigator.clipboard.writeText(link);
    alert('Referral link copied to clipboard!');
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

  const handleBuyBulkTokens = async () => {
    const amountToBuy = parseInt(bulkTokenAmount) || 0;
    if (amountToBuy < 500) {
      alert("Minimum bulk purchase is 500 tokens.");
      setBulkTokenAmount(500);
      return;
    }

    setLoading(true);
    try {
      const responseData = await fetchApi('/payments/agency-token-order', { 
        method: 'POST',
        body: JSON.stringify({ amount: amountToBuy })
      });
      
      const options = {
        key: "rzp_test_TLInG4bP0tyHXW", 
        amount: responseData.amount,
        currency: responseData.currency,
        name: "Agency Bulk Tokens",
        description: `Purchase ${bulkTokenAmount} Tokens at 20% Discount`,
        order_id: responseData.orderId,
        handler: async function (response) {
          alert(`Bulk Token Purchase Successful!`);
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
      await fetchApi('/agency/distribute-tokens', {
        method: 'POST',
        body: JSON.stringify({ userId, amount })
      });
      alert(`Successfully distributed ${amount} tokens!`);
      setDistributeAmounts(prev => ({ ...prev, [userId]: '' }));
      await fetchData();
    } catch (err) {
      alert(err.message || 'Failed to distribute tokens');
    } finally {
      setIsDistributing(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return <div className="text-red-500 text-center mt-10">Error: {error}</div>;
  }

  if (!data) return null;

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-slate-50">
      
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-r border-slate-200 flex flex-col justify-between shadow-sm flex-shrink-0">
        <div className="p-6">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mb-1">Agency</h1>
          <p className="text-xs text-slate-500 truncate mb-8">{data.agencyName}</p>
          
          <nav className="space-y-2">
            <button 
              onClick={() => setActiveTab('overview')}
              className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'overview' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              Dashboard (Analytics)
            </button>
            <button 
              onClick={() => setActiveTab('links')}
              className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'links' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              Invite Links
            </button>
            <button 
              onClick={() => setActiveTab('employees')}
              className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'employees' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              Employees
            </button>
          </nav>
        </div>
        
        <div className="p-6 border-t border-slate-100">
          <button 
            onClick={handleLogout} 
            className="w-full text-left px-4 py-2 text-sm text-slate-500 hover:text-slate-900 font-medium transition-colors"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-8 overflow-y-auto">
        
        {/* TAB 1: OVERVIEW & ANALYTICS */}
        {activeTab === 'overview' && (
          <div className="animate-in fade-in duration-300">
            
            {/* GAMIFICATION & TIER PROGRESS */}
            <div className="bg-white rounded-2xl p-6 mb-8 text-slate-900 shadow-sm border border-slate-200 relative overflow-hidden">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-6 relative z-10 gap-4">
                <div>
                  <h2 className="text-slate-500 font-bold tracking-widest text-xs uppercase mb-1">Current Commission Tier</h2>
                  <div className="text-3xl font-extrabold text-blue-700">
                    {data.commissionTier}
                  </div>
                </div>
                <div className="md:text-right">
                  <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Total Commission Earned</p>
                  <p className="text-2xl font-extrabold text-emerald-600">₹{data.revenueBalance.toLocaleString()}</p>
                </div>
              </div>

              {data.nextTierThreshold && (
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-5 relative z-10">
                  <div className="flex justify-between items-end mb-3">
                    <div>
                      <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Current Sales Progress</p>
                      <p className="text-lg font-bold text-slate-900">₹{data.totalTokenPurchases.toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-blue-600 font-bold text-sm">₹{(data.nextTierThreshold - data.totalTokenPurchases).toLocaleString()} more</p>
                      <p className="text-slate-500 text-xs">to unlock {data.nextTierName}</p>
                    </div>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2.5 mb-2 overflow-hidden relative">
                    <div 
                      className="bg-blue-600 h-full rounded-full transition-all duration-1000 ease-out" 
                      style={{ width: `${Math.max(2, Math.min(100, (data.totalTokenPurchases / data.nextTierThreshold) * 100))}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-slate-500 text-center font-medium">Unlock higher commissions and earn more automatically from your team's purchases.</p>
                </div>
              )}
              {!data.nextTierThreshold && (
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-5 text-center relative z-10">
                  <span className="text-2xl mb-2 block">🎉</span>
                  <p className="text-emerald-700 text-sm font-bold">You have reached the maximum Gold Tier!</p>
                  <p className="text-emerald-600 text-xs mt-1">You are earning the highest possible commission on all team purchases.</p>
                </div>
              )}
            </div>

            {/* TEAM IMPACT ANALYTICS */}
            <div className="mb-8">
              <h3 className="text-lg font-bold text-slate-800 mb-3">Your Team's Impact</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {/* Tokens Used */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 text-center shadow-sm hover:shadow-md transition-shadow group">
                  <div className="w-8 h-8 mx-auto bg-slate-50 text-slate-400 rounded-full flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                  </div>
                  <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase mb-1">Tokens Used</p>
                  <p className="text-2xl font-black text-slate-800">{data.totalTokensUsed}</p>
                </div>
                
                {/* Videos Generated */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 text-center shadow-sm hover:shadow-md transition-shadow group">
                  <div className="w-8 h-8 mx-auto bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                  </div>
                  <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase mb-1">Videos Generated</p>
                  <p className="text-2xl font-black text-blue-600">{data.totalTokensUsed}</p>
                </div>

                {/* Time Saved */}
                <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4 text-center shadow-sm hover:shadow-md transition-shadow group">
                  <div className="w-8 h-8 mx-auto bg-indigo-100 text-indigo-500 rounded-full flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                  </div>
                  <p className="text-[10px] font-bold tracking-wider text-indigo-500 uppercase mb-1">Time Saved</p>
                  <p className="text-2xl font-black text-indigo-700">
                    {data.hoursSaved} <span className="text-sm font-medium text-indigo-500">hrs</span>
                  </p>
                </div>

                {/* Value Saved */}
                <div className="bg-emerald-500 text-white rounded-xl p-4 text-center shadow-md relative overflow-hidden group hover:bg-emerald-600 transition-colors">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -mr-12 -mt-12 pointer-events-none"></div>
                  <div className="w-8 h-8 mx-auto bg-white/20 rounded-full flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                  </div>
                  <p className="text-[10px] font-bold tracking-wider text-emerald-100 uppercase mb-1">Total Value Saved</p>
                  <p className="text-2xl font-black text-white">₹{(data.hoursSaved * 500).toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
               {/* Agency Wallet Bulk Buy Card */}
               <div className="md:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
                 
                 {/* Wallet Balance Card */}
                 <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-5 shadow-sm flex items-center gap-5 w-full md:w-auto md:min-w-[280px]">
                   <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center shrink-0">
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                     </svg>
                   </div>
                   <div>
                     <p className="text-blue-600 text-[10px] font-bold tracking-widest uppercase mb-1">Company Wallet</p>
                     <p className="text-3xl font-black text-slate-800">{data.tokenBalance} <span className="text-sm font-medium text-slate-500">Tokens</span></p>
                   </div>
                 </div>

                 {/* Buy Section */}
                 <div className="flex-1 flex flex-col md:items-end w-full">
                   <p className="text-slate-500 text-xs max-w-sm md:text-right mb-4">
                     Buy tokens in bulk at a 20% discount (Minimum 500 tokens). Normal price is ₹20/token, your price is ₹16/token.
                   </p>
                   <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto justify-end">
                    <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg overflow-hidden">
                      <span className="px-3 text-xs text-slate-500 font-medium">Tokens</span>
                      <select 
                        value={bulkTokenAmount}
                        onChange={(e) => setBulkTokenAmount(Number(e.target.value))}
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
                      onClick={handleBuyBulkTokens}
                      className="w-full sm:w-auto px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold transition-all shadow-sm whitespace-nowrap"
                    >
                      Buy for ₹{(Math.max(500, bulkTokenAmount || 0) * 16).toLocaleString()}
                    </button>
                  </div>
                </div>
              </div>
               <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex-1 flex flex-col justify-center">
                  <h3 className="text-slate-500 text-xs font-medium mb-1 uppercase tracking-wider">Employee Purchases</h3>
                  <p className="text-2xl font-bold text-slate-800">₹{data.totalTokenPurchases.toLocaleString()}</p>
                </div>
            </div>

            {/* Commission History */}
            <h2 className="text-lg font-bold text-slate-800 mb-4">Commission History</h2>
            {data.commissions && data.commissions.length > 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[500px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="py-3 px-4 text-xs font-semibold text-slate-600 uppercase">Date</th>
                      <th className="py-3 px-4 text-xs font-semibold text-slate-600 uppercase">Tokens</th>
                      <th className="py-3 px-4 text-xs font-semibold text-slate-600 uppercase">Amount</th>
                      <th className="py-3 px-4 text-xs font-semibold text-slate-600 uppercase text-right">Commission</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.commissions.map((comm) => (
                      <tr key={comm._id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4 text-sm text-slate-600">{new Date(comm.createdAt).toLocaleDateString()}</td>
                        <td className="py-3 px-4 text-sm font-medium text-slate-900">{comm.tokenAmount}</td>
                        <td className="py-3 px-4 text-sm text-slate-600">₹{comm.purchaseAmount.toLocaleString()}</td>
                        <td className="py-3 px-4 text-sm font-bold text-emerald-600 text-right">+₹{comm.commissionAmount.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-8 text-center">
                <p className="text-sm text-slate-500">No commissions earned yet.</p>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: INVITE LINKS */}
        {activeTab === 'links' && (
          <div className="animate-in fade-in duration-300">
            <h2 className="text-xl font-bold text-slate-800 mb-6">Invite Links</h2>
            
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm mb-6">
              <h3 className="text-sm font-bold text-slate-700 mb-2">Permanent Referral Link</h3>
              <p className="text-xs text-slate-500 mb-4">This link never expires. Use it on your website or social media.</p>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 border border-slate-200 w-full md:w-max px-4 py-3 rounded-lg overflow-hidden">
                <span className="font-mono font-bold tracking-wider text-slate-800 break-all">{data.referralCode}</span>
                <button 
                  onClick={() => copyToClipboard(data.referralCode)}
                  className="w-full sm:w-auto shrink-0 bg-blue-600 text-white hover:bg-blue-700 px-3 py-1.5 rounded text-xs font-semibold transition-colors shadow-sm"
                >
                  Copy Link
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm mb-6">
              <h3 className="text-sm font-bold text-slate-700 mb-2">Generate Temporary Invite Link</h3>
              <p className="text-xs text-slate-500 mb-4">Create a time-limited link for temporary campaigns.</p>
              <div className="flex flex-col sm:flex-row gap-3 items-end">
                <div className="w-full sm:w-48">
                   <select
                     value={expiresInHours}
                     onChange={(e) => setExpiresInHours(e.target.value)}
                     className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                   >
                     <option value="1">1 Hour</option>
                     <option value="24">24 Hours</option>
                     <option value="168">7 Days</option>
                   </select>
                </div>
                <button 
                  onClick={handleGenerateLink}
                  disabled={isGenerating}
                  className="w-full sm:w-auto px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold transition-all shadow-sm disabled:opacity-70"
                >
                  {isGenerating ? 'Generating...' : 'Generate Link'}
                </button>
              </div>
            </div>

            {data.activeLinks && data.activeLinks.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-slate-700 mb-3">Active Temporary Links</h3>
                <div className="flex flex-col gap-2">
                  {data.activeLinks.map(link => {
                    const expiresDate = new Date(link.expiresAt);
                    return (
                      <div key={link._id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
                         <div className="flex flex-wrap items-center gap-3">
                           <span className="font-mono font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded text-sm border border-blue-100 break-all">{link.code}</span>
                           <span className="text-xs text-slate-500 whitespace-nowrap">Expires: {expiresDate.toLocaleDateString()} {expiresDate.toLocaleTimeString()}</span>
                         </div>
                         <button 
                            onClick={() => copyToClipboard(link.code)}
                            className="w-full sm:w-auto text-slate-600 hover:text-slate-900 font-medium text-xs px-3 py-2 sm:py-1.5 bg-slate-100 rounded hover:bg-slate-200 transition-colors shrink-0"
                          >
                            Copy
                          </button>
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
          <div className="animate-in fade-in duration-300">
             <div className="flex justify-between items-center mb-6">
               <h2 className="text-xl font-bold text-slate-800">Referred Employees</h2>
               <div className="text-sm text-slate-500">
                 Company Wallet: <strong className="text-slate-900">{data.tokenBalance}</strong> Tokens
               </div>
             </div>
             
             {data.referredUsers && data.referredUsers.length > 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[650px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="py-3 px-4 text-xs font-semibold text-slate-600 uppercase">Name</th>
                      <th className="py-3 px-4 text-xs font-semibold text-slate-600 uppercase text-center">Available Tokens</th>
                      <th className="py-3 px-4 text-xs font-semibold text-slate-600 uppercase text-center">Tokens Used</th>
                      <th className="py-3 px-4 text-xs font-semibold text-slate-600 uppercase text-right">Distribute Tokens</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.referredUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="text-sm font-medium text-slate-900">{user.name}</div>
                          <div className="text-xs text-slate-500">{user.email}</div>
                        </td>
                        <td className="py-3 px-4 text-sm font-bold text-blue-600 text-center">{user.tokenBalance}</td>
                        <td className="py-3 px-4 text-sm font-bold text-slate-700 text-center">{user.tokensUsed}</td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <input 
                              type="number"
                              min="1"
                              placeholder="Amt"
                              value={distributeAmounts[user.id] || ''}
                              onChange={(e) => setDistributeAmounts(prev => ({...prev, [user.id]: e.target.value}))}
                              className="w-16 bg-slate-50 border border-slate-300 rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <button 
                              onClick={() => handleDistribute(user.id)}
                              disabled={isDistributing}
                              className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md text-xs font-semibold transition-colors disabled:opacity-70"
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
            ) : (
              <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-12 text-center">
                <p className="text-sm text-slate-500">No employees have joined using your link yet.</p>
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}
