"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

export default function UserDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [tokenBalance, setTokenBalance] = useState(0);
  const [loading, setLoading] = useState(false);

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
    }
  }, [router]);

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
          
          // Optimistically update UI
          setTokenBalance((prev) => prev + 100);
          
          // Update local storage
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

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/login');
  };

  if (!user) return null;

  return (
    <div className="pt-8 pb-16">
      <div className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Employee Dashboard</h1>
          <p className="text-slate-500 mt-1">Welcome, {user.name} (Linked to Agency)</p>
        </div>
        <button 
          onClick={handleLogout} 
          className="text-slate-500 hover:text-slate-900 font-medium transition-colors bg-white border border-slate-200 px-4 py-2 rounded-lg shadow-sm"
        >
          Sign Out
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-4">
        {/* Token Balance Card */}
        <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-md flex flex-col justify-center items-center text-center">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-slate-500 text-lg font-medium mb-1">My Token Balance</h3>
          <p className="text-6xl font-extrabold text-slate-800 mb-2">{tokenBalance}</p>
          <p className="text-sm text-slate-400">Tokens available for platform services.</p>
        </div>

        {/* Buy Tokens Card */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-3xl p-8 shadow-md relative overflow-hidden flex flex-col justify-center items-center text-center">
          <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-4 relative z-10">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-3 relative z-10">Buy 100 Tokens</h2>
          <p className="text-slate-600 mb-8 relative z-10 text-sm max-w-xs">
            Purchase 100 tokens for <strong>₹2,000</strong>. Your linked agency will automatically receive a <strong>10% commission (₹200)</strong>.
          </p>
          <button 
            onClick={handleBuyTokens}
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 px-8 rounded-xl shadow-lg shadow-blue-500/30 transition-all transform hover:-translate-y-0.5 disabled:opacity-70 disabled:transform-none relative z-10"
          >
            {loading ? 'Connecting to Gateway...' : 'Buy Tokens (₹2,000)'}
          </button>
        </div>
      </div>
    </div>
  );
}
