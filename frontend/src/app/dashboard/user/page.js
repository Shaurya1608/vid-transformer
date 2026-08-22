"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

export default function UserDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [tokenBalance, setTokenBalance] = useState(0);
  const [tokensUsed, setTokensUsed] = useState(0);
  const [loading, setLoading] = useState(false);
  const [useAmount, setUseAmount] = useState(10);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (!userData) {
      router.push('/login');
    } else {
      const parsedUser = JSON.parse(userData);
      if (parsedUser.role === 'AGENCY') {
        router.push('/dashboard/agency');
        return;
      }
      setUser(parsedUser);
      setTokenBalance(parsedUser.tokenBalance || 0);
      setTokensUsed(parsedUser.tokensUsed || 0);
      fetchUserData(parsedUser);
    }
  }, [router]);

  const fetchUserData = async (currentUser) => {
    try {
      const data = await fetchApi('/user/me');
      setTokenBalance(data.tokenBalance);
      setTokensUsed(data.tokensUsed);
      const updatedUser = { ...currentUser, tokenBalance: data.tokenBalance, tokensUsed: data.tokensUsed };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
    } catch (err) {
      console.error("Failed to fetch fresh user data", err);
    }
  };

  const handleBuyTokens = async () => {
    setLoading(true);
    try {
      const data = await fetchApi('/payments/create-token-order', { method: 'POST' });
      
      const options = {
        key: "rzp_test_TLInG4bP0tyHXW", 
        amount: data.amount,
        currency: data.currency,
        name: "Platform Tokens",
        description: "Purchase 100 Tokens",
        order_id: data.orderId,
        handler: function (response) {
          alert(`Token Purchase Successful! Payment ID: ${response.razorpay_payment_id}\n\nYour linked agency has automatically received a 10% (₹200) commission!`);
          
          setTokenBalance((prev) => prev + 100);
          
          const updatedUser = { ...user, tokenBalance: tokenBalance + 100 };
          localStorage.setItem('user', JSON.stringify(updatedUser));
          setUser(updatedUser);
        },
        prefill: {
          name: user?.name,
          email: user?.email,
        },
        theme: {
          color: "#2563EB", // Tailwind blue-600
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

  const handleUseTokens = async () => {
    if (useAmount <= 0) {
      alert("Please enter a valid amount to use.");
      return;
    }
    if (useAmount > tokenBalance) {
      alert("You do not have enough tokens.");
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetchApi('/user/use-tokens', {
        method: 'POST',
        body: JSON.stringify({ amount: parseInt(useAmount) })
      });
      
      setTokenBalance(response.tokenBalance);
      setTokensUsed(response.tokensUsed);
      
      const updatedUser = { ...user, tokenBalance: response.tokenBalance, tokensUsed: response.tokensUsed };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      
      alert(`Successfully used ${useAmount} tokens!`);
      setUseAmount(10);
    } catch (err) {
      alert(err.message || 'Failed to use tokens');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/login');
  };

  if (!user) return null;

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-slate-50">
      
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-r border-slate-200 flex flex-col justify-between shadow-sm flex-shrink-0">
        <div className="p-6">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mb-1">Employee</h1>
          <p className="text-xs text-slate-500 truncate mb-8">{user.name}</p>
          
          <nav className="space-y-2">
            <button 
              onClick={() => setActiveTab('dashboard')}
              className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'dashboard' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              My Tokens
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
        {activeTab === 'dashboard' && (
          <div className="animate-in fade-in duration-300 max-w-5xl">
            <h2 className="text-xl font-bold text-slate-800 mb-6">Token Management</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              
              {/* Token Balance Card */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-center">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-slate-500 text-sm font-medium mb-1">Available Tokens</h3>
                <p className="text-5xl font-extrabold text-slate-800 mb-4">{tokenBalance}</p>
                
                <div className="flex items-center text-xs text-slate-500 bg-slate-50 border border-slate-100 p-3 rounded-lg">
                  <span className="font-semibold text-slate-700">{tokensUsed}</span>&nbsp;Tokens Used (Lifetime)
                </div>
              </div>

              {/* Buy Tokens Card */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl p-6 shadow-sm relative overflow-hidden flex flex-col justify-center">
                <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-4 relative z-10">
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <h2 className="text-xl font-bold text-slate-900 mb-2 relative z-10">Buy 100 Tokens</h2>
                <p className="text-slate-600 mb-6 relative z-10 text-xs">
                  Purchase 100 tokens for <strong>₹2,000</strong>. Your linked agency will receive a <strong>10% commission (₹200)</strong> automatically.
                </p>
                <button 
                  onClick={handleBuyTokens}
                  disabled={loading}
                  className="w-max bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-6 rounded-lg shadow-sm transition-all disabled:opacity-70 relative z-10 text-sm"
                >
                  {loading ? 'Connecting...' : 'Buy Tokens (₹2,000)'}
                </button>
              </div>
            </div>

            {/* Use Tokens Section */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 mb-1">Simulate Usage</h3>
                  <p className="text-slate-500 text-xs max-w-md">
                    Use tokens to test the platform. This deducts from your balance and instantly updates your agency's tracking dashboard.
                  </p>
                </div>
                <div className="flex gap-3 w-full md:w-auto">
                  <input 
                    type="number"
                    min="1"
                    value={useAmount}
                    onChange={(e) => setUseAmount(e.target.value)}
                    className="w-full md:w-24 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                  />
                  <button 
                    onClick={handleUseTokens}
                    disabled={loading || tokenBalance < useAmount}
                    className="w-full md:w-auto px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold transition-all shadow-sm disabled:opacity-70 whitespace-nowrap"
                  >
                    {loading ? 'Processing...' : 'Use Tokens'}
                  </button>
                </div>
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
}
