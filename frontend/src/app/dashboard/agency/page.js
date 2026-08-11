"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

export default function AgencyDashboard() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Link generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [expiresInHours, setExpiresInHours] = useState('24'); // default 24h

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
      // Refresh dashboard to show the new active link
      await fetchData();
    } catch (err) {
      alert(err.message || 'Failed to generate link');
    } finally {
      setIsGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return <div className="text-red-500 text-center mt-10">Error: {error}</div>;
  }

  if (!data) return null;

  return (
    <div className="pt-8 pb-16">
      <div className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Agency Dashboard</h1>
          <p className="text-slate-500 mt-1">Welcome back, {data.agencyName}</p>
        </div>
        <button 
          onClick={handleLogout} 
          className="text-slate-500 hover:text-slate-900 font-medium transition-colors bg-white border border-slate-200 px-4 py-2 rounded-lg shadow-sm"
        >
          Sign Out
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
        {/* Main Balance Card */}
        <div className="lg:col-span-2 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl p-8 shadow-xl text-white relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-20 -mt-20"></div>
          
          <div>
            <h3 className="text-blue-100 text-lg font-medium mb-1 relative z-10">Total Revenue Balance</h3>
            <p className="text-5xl md:text-6xl font-bold relative z-10 mb-6">
              ₹{data.revenueBalance.toLocaleString()}
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 relative z-10">
             <div className="flex items-center bg-black/20 w-max px-4 py-2 rounded-xl backdrop-blur-sm">
              <span className="text-blue-200 mr-3 text-sm">Permanent Link:</span>
              <span className="font-mono font-bold tracking-wider">{data.referralCode}</span>
              <button 
                onClick={() => copyToClipboard(data.referralCode)}
                className="ml-4 bg-white text-blue-700 hover:bg-blue-50 px-3 py-1 rounded text-sm font-semibold transition-colors"
              >
                Copy
              </button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="flex flex-col gap-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-md flex-1 flex flex-col justify-center">
            <h3 className="text-slate-500 text-sm font-medium mb-1">Total Referred Users</h3>
            <p className="text-4xl font-bold text-slate-800">{data.totalReferredUsers}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-md flex-1 flex flex-col justify-center">
            <h3 className="text-slate-500 text-sm font-medium mb-1">Total Token Purchases</h3>
            <p className="text-4xl font-bold text-slate-800">₹{data.totalTokenPurchases.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Temporary Links Generation Section */}
      <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm mb-10">
        <h2 className="text-xl font-bold text-slate-900 mb-4">Generate Temporary Invite Link</h2>
        <p className="text-slate-500 mb-6 text-sm">
          Create a time-limited referral link that automatically expires. Ideal for temporary campaigns or one-off invites.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 items-end">
          <div className="w-full sm:w-64">
             <label className="block text-sm font-medium text-slate-700 mb-1.5">Expiration Time</label>
             <select
               value={expiresInHours}
               onChange={(e) => setExpiresInHours(e.target.value)}
               className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
             >
               <option value="1">1 Hour</option>
               <option value="24">24 Hours</option>
               <option value="168">7 Days</option>
             </select>
          </div>
          <button 
            onClick={handleGenerateLink}
            disabled={isGenerating}
            className="w-full sm:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition-all shadow-md disabled:opacity-70"
          >
            {isGenerating ? 'Generating...' : 'Generate Temporary Link'}
          </button>
        </div>

        {/* Active Temporary Links List */}
        {data.activeLinks && data.activeLinks.length > 0 && (
          <div className="mt-8">
            <h3 className="text-sm font-bold text-slate-700 mb-3 uppercase tracking-wide">Active Temporary Links</h3>
            <div className="flex flex-col gap-3">
              {data.activeLinks.map(link => {
                const expiresDate = new Date(link.expiresAt);
                return (
                  <div key={link._id} className="flex justify-between items-center p-4 bg-slate-50 border border-slate-200 rounded-xl">
                     <div className="flex items-center gap-4">
                       <span className="font-mono font-bold text-blue-600 bg-blue-100 px-3 py-1 rounded-lg">{link.code}</span>
                       <span className="text-sm text-slate-500">
                         Expires: {expiresDate.toLocaleString()}
                       </span>
                     </div>
                     <button 
                        onClick={() => copyToClipboard(link.code)}
                        className="text-blue-600 hover:text-blue-800 font-medium text-sm px-3 py-1 bg-white border border-slate-200 rounded shadow-sm"
                      >
                        Copy Link
                      </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Commission History */}
      <h2 className="text-2xl font-bold text-slate-900 mb-6">Commission History</h2>
      
      {data.commissions && data.commissions.length > 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="py-4 px-6 text-sm font-semibold text-slate-600">Date</th>
                <th className="py-4 px-6 text-sm font-semibold text-slate-600">Tokens Purchased</th>
                <th className="py-4 px-6 text-sm font-semibold text-slate-600">Purchase Amount</th>
                <th className="py-4 px-6 text-sm font-semibold text-slate-600 text-right">Commission Earned (10%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.commissions.map((comm) => (
                <tr key={comm._id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-4 px-6 text-sm text-slate-600">
                    {new Date(comm.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-4 px-6 text-sm font-medium text-slate-900">
                    {comm.tokenAmount} Tokens
                  </td>
                  <td className="py-4 px-6 text-sm text-slate-600">
                    ₹{comm.purchaseAmount.toLocaleString()}
                  </td>
                  <td className="py-4 px-6 text-sm font-bold text-emerald-600 text-right">
                    +₹{comm.commissionAmount.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-12 text-center">
          <p className="text-slate-500">No commissions earned yet. Share your referral link to get started!</p>
        </div>
      )}
    </div>
  );
}
