"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';
import { Sparkles, ShoppingBag, Video, PlaySquare, Image as ImageIcon, MessageSquare, Play, CheckCircle2, FastForward, LogOut, Users, Copy, Gift, Flame } from 'lucide-react';

const ACTION_PRICES = [
  { id: 'transcribe_1hr', name: 'Transcribe 1hr Video', sparks: 100, icon: Video },
  { id: 'generate_clip', name: 'Generate 1 Short Clip', sparks: 8, icon: PlaySquare },
  { id: 'ai_thumbnail', name: 'AI Thumbnail', sparks: 12, icon: ImageIcon },
  { id: 'social_post', name: 'Social Post Generation', sparks: 15, icon: MessageSquare },
  { id: 'youtube_import', name: 'YouTube Import', sparks: 75, icon: Play },
  { id: 'ai_chat', name: 'AI Assist / Chat', sparks: 2, icon: MessageSquare },
  { id: 'priority_render', name: 'Priority Render', sparks: 25, icon: FastForward },
];

const PACKS = [
  { id: 'plan_starter', name: 'Starter Plan', usdPrice: 20, price: 1912, sparks: 2000, popular: false, bestFor: 'Solo creators just starting out' },
  { id: 'plan_creator', name: 'Creator Plan', usdPrice: 50, price: 4780, sparks: 5000, popular: true, bestFor: 'The main/best-value plan' },
  { id: 'plan_pro', name: 'Pro Plan', usdPrice: 100, price: 9560, sparks: 10000, popular: false, bestFor: 'Teams / heavy users' }
];

export default function UserDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [sparkBalance, setSparkBalance] = useState(0);
  const [sparksUsed, setSparksUsed] = useState(0);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState({});
  const [activeTab, setActiveTab] = useState('dashboard');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [currentStreak, setCurrentStreak] = useState(0);
  const [userReferralCode, setUserReferralCode] = useState('');
  const [showLowBalanceModal, setShowLowBalanceModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (!token || !userData) {
      router.push('/login');
      return;
    }
    
    const parsedUser = JSON.parse(userData);
    if (parsedUser.role === 'AGENCY') {
      router.push('/dashboard/agency');
      return;
    } else if (parsedUser.role === 'SUPERADMIN') {
      router.push('/dashboard/superadmin');
      return;
    }

    setUser(parsedUser);
    setSparkBalance(parsedUser.sparkBalance || 0);
    setSparksUsed(parsedUser.sparksUsed || 0);
    fetchUserData(parsedUser);
  }, [router]);

  const fetchUserData = async (currentUser) => {
    try {
      const data = await fetchApi('/user/me');
      setSparkBalance(data.sparkBalance);
      setSparksUsed(data.sparksUsed);
      setCurrentStreak(data.currentStreak || 0);
      setUserReferralCode(data.userReferralCode || '');
      const updatedUser = { ...currentUser, sparkBalance: data.sparkBalance, sparksUsed: data.sparksUsed };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        router.push('/login');
      }
      console.error("Failed to fetch fresh user data", err);
    }
  };

  const handleBuySparks = async (packId) => {
    setLoading(true);
    setSuccessMsg('');
    setErrorMsg('');
    try {
      const data = await fetchApi('/payments/create-spark-order', { 
        method: 'POST',
        body: JSON.stringify({ packId })
      });
      
      const options = {
        key: "rzp_test_TLInG4bP0tyHXW", 
        amount: data.amount,
        currency: data.currency,
        name: "Platform Sparks ⚡",
        description: `Purchase ${data.sparks} Sparks ⚡`,
        order_id: data.orderId,
        handler: async function (response) {
          try {
            await fetchApi('/payments/verify-spark-order', {
              method: 'POST',
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              })
            });

            setSuccessMsg(`Successfully purchased ${data.sparks} Sparks ⚡!`);
            setSparkBalance((prev) => prev + data.sparks);
            const updatedUser = { ...user, sparkBalance: sparkBalance + data.sparks };
            localStorage.setItem('user', JSON.stringify(updatedUser));
            setUser(updatedUser);
            
            setTimeout(() => setSuccessMsg(''), 5000);
          } catch (err) {
            setErrorMsg('Payment successful but failed to verify on server. Please contact support.');
          }
        },
        prefill: {
          name: user?.name,
          email: user?.email,
        },
        theme: {
          color: "#2563eb", 
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response){
        setErrorMsg('Payment failed. Please try again.');
      });
      rzp.open();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to initiate purchase');
    } finally {
      setLoading(false);
    }
  };

  const handleUseSparks = async (action) => {
    if (sparkBalance < action.sparks) {
      setPendingAction(action);
      setShowLowBalanceModal(true);
      return;
    }

    setActionLoading(prev => ({ ...prev, [action.id]: true }));
    setSuccessMsg('');
    setErrorMsg('');
    try {
      const data = await fetchApi('/user/use-sparks', {
        method: 'POST',
        body: JSON.stringify({ actionId: action.id })
      });
      
      setSparkBalance(data.sparkBalance);
      setSparksUsed(data.sparksUsed);
      setCurrentStreak(data.currentStreak || 0);
      const updatedUser = { ...user, sparkBalance: data.sparkBalance, sparksUsed: data.sparksUsed };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      
      let msg = `Simulated "${action.name}". Used ${data.cost} Sparks ⚡!`;
      if (data.streakBonus && data.streakBonus > 0) {
        msg += ` 🔥 STREAK BONUS! You earned ${data.streakBonus} extra Sparks!`;
      }
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(''), 6000);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to use sparks');
      setTimeout(() => setErrorMsg(''), 4000);
    } finally {
      setActionLoading(prev => ({ ...prev, [action.id]: false }));
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/login');
  };

  if (!user) return null;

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
                  <h1 className="text-lg font-extrabold text-slate-900 tracking-tight leading-none truncate">{user.name}</h1>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Creator Portal</p>
                </div>
              </div>
              
              <button 
                onClick={handleLogout} 
                className="md:hidden p-2 bg-slate-50 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors shrink-0 border border-slate-200/50"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
            
            <nav className="flex flex-row md:flex-col gap-2 overflow-x-auto pb-1 md:pb-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {[
                { id: 'dashboard', label: 'My Sparks ⚡', icon: Sparkles },
                { id: 'store', label: 'Top-up Store', icon: ShoppingBag },
                { id: 'referrals', label: 'Refer a Friend', icon: Users }
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button 
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-auto md:w-full shrink-0 flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 group ${
                      activeTab === tab.id 
                        ? 'bg-blue-50 text-blue-700 shadow-sm shadow-blue-100/50' 
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
                    {tab.label}
                  </button>
                )
              })}
            </nav>
          </div>
          
          <div className="hidden md:block p-4 md:p-5 border-t border-slate-100/60 mt-auto">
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
        <main className="flex-1 overflow-y-auto relative h-[calc(100%-4rem)] md:h-full bg-slate-50/50">
          <div className="absolute top-0 inset-x-0 h-64 bg-gradient-to-b from-blue-50/80 to-transparent pointer-events-none"></div>

          <div className="relative z-10 p-4 md:p-6 lg:p-8 max-w-6xl mx-auto pb-24 md:pb-8">
            
            {successMsg && (
              <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200/60 rounded-xl flex items-center gap-3 animate-in slide-in-from-top-4 shadow-sm shadow-emerald-100">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                </div>
                <p className="text-sm font-semibold text-emerald-800">{successMsg}</p>
              </div>
            )}

            {errorMsg && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200/60 rounded-xl flex items-center gap-3 animate-in slide-in-from-top-4 shadow-sm shadow-red-100">
                <p className="text-sm font-semibold text-red-800">{errorMsg}</p>
              </div>
            )}

            {sparkBalance > 0 && sparkBalance < 50 && (
              <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-amber-800 animate-in fade-in slide-in-from-top-4 shadow-sm shadow-amber-100/50">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center shrink-0">
                    <span className="text-amber-600 font-bold">!</span>
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">Low Spark Balance</h4>
                    <p className="text-xs opacity-90">You have {sparkBalance} Sparks remaining. Top-up to avoid interruption.</p>
                  </div>
                </div>
                <button 
                  onClick={() => setActiveTab('store')}
                  className="px-3 py-1.5 bg-amber-600 text-white text-xs font-bold rounded-lg hover:bg-amber-700 transition-colors shadow-sm"
                >
                  Top Up
                </button>
              </div>
            )}

            {activeTab === 'dashboard' && (
              <div className="animate-in fade-in duration-500">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">Platform Dashboard</h2>
                      {currentStreak > 0 && (
                        <div className="bg-orange-50 border border-orange-100 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                          <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
                          <span className="text-xs font-bold text-orange-700">{currentStreak} Day Streak</span>
                        </div>
                      )}
                    </div>
                    <p className="text-slate-500 mt-1 text-sm font-medium">Manage your workflow usage and available Sparks.</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-6 mb-8">
                  {/* Spark Balance Card */}
                  <div className="bg-white rounded-[1.5rem] p-5 md:p-6 shadow-sm border border-slate-200/60 relative overflow-hidden flex flex-col justify-center">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-100/50 to-indigo-100/50 rounded-full blur-3xl pointer-events-none"></div>
                    
                    <div className="flex items-start justify-between relative z-10 mb-6">
                      <div>
                        <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-3 border border-blue-100">
                          <Sparkles className="h-5 w-5" />
                        </div>
                        <h3 className="text-slate-500 text-[11px] font-bold uppercase tracking-wider mb-2">Available Sparks ⚡</h3>
                      </div>
                      <div className="bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 text-right">
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Lifetime Sparks Used</p>
                        <p className="text-sm font-bold text-slate-700">{sparksUsed.toLocaleString()} ⚡</p>
                      </div>
                    </div>
                    
                    <div className="relative z-10">
                      <p className="text-4xl md:text-6xl font-black text-slate-900 tracking-tighter tabular-nums drop-shadow-sm">
                        {sparkBalance.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Action Menu */}
                <div className="bg-white rounded-[1.5rem] p-5 shadow-sm border border-slate-200/60">
                  <div className="mb-5">
                    <h3 className="text-lg font-extrabold text-slate-900 mb-1">Action Menu</h3>
                    <p className="text-slate-500 text-sm">Simulate platform actions. Sparks will be deducted from your balance immediately.</p>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {ACTION_PRICES.map((action) => {
                      const Icon = action.icon;
                      const canAfford = sparkBalance >= action.sparks;
                      const isProcessing = actionLoading[action.id];

                      return (
                        <button
                          key={action.id}
                          onClick={() => handleUseSparks(action)}
                          disabled={isProcessing}
                          className={`relative overflow-hidden group p-4 rounded-2xl border text-left transition-all duration-300
                            ${canAfford 
                              ? 'bg-slate-50 border-slate-200/60 hover:border-blue-300 hover:bg-blue-50/50 hover:shadow-md hover:shadow-blue-100/50' 
                              : 'bg-slate-50/50 border-slate-200/40 hover:bg-slate-100'
                            }
                          `}
                        >
                          <div className="flex justify-between items-start mb-3">
                            <div className={`p-2 rounded-xl border ${canAfford ? 'bg-white border-slate-200 text-slate-700 shadow-sm group-hover:text-blue-600 group-hover:border-blue-200' : 'bg-slate-100 border-slate-200 text-slate-400'}`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className={`px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-wider border ${canAfford ? 'bg-blue-50 border-blue-100 text-blue-700' : 'bg-slate-100 border-slate-200 text-slate-500'}`}>
                              {action.sparks} ⚡
                            </div>
                          </div>
                          <h4 className={`text-sm font-bold ${canAfford ? 'text-slate-900' : 'text-slate-500'}`}>{action.name}</h4>
                          
                          {isProcessing && (
                            <div className="absolute inset-0 bg-white/80 backdrop-blur-[2px] flex items-center justify-center">
                              <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'store' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="text-center mb-10 mt-4 md:mt-8">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 text-blue-600 rounded-2xl mb-6 shadow-inner border border-blue-200">
                    <ShoppingBag className="w-8 h-8" />
                  </div>
                  <h2 className="text-2xl md:text-3xl font-black text-slate-900 mb-8 tracking-tight">Choose your Plan ⚡</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
                  {PACKS.map(pack => (
                    <div 
                      key={pack.id}
                      className={`relative bg-white rounded-3xl p-1 transition-all duration-300 ${pack.popular ? 'bg-gradient-to-b from-blue-400 to-indigo-600 shadow-xl shadow-blue-900/10 hover:scale-[1.02] hover:-translate-y-1' : 'border border-slate-200/80 shadow-sm hover:shadow-md hover:border-slate-300 hover:-translate-y-1'}`}
                    >
                      {pack.popular && (
                        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[10px] font-black uppercase tracking-widest py-1.5 px-4 rounded-full shadow-lg shadow-blue-500/30 whitespace-nowrap z-20">
                          Most Popular
                        </div>
                      )}
                      <div className="bg-white rounded-[22px] p-6 md:p-8 h-full flex flex-col relative overflow-hidden z-10">
                        {pack.popular && <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full blur-3xl"></div>}
                        
                        <h3 className="text-slate-500 font-bold mb-1 uppercase tracking-wider text-xs">{pack.name}</h3>
                        <p className="text-slate-400 text-[11px] mb-4 font-medium h-4">{pack.bestFor}</p>
                        <div className="flex items-baseline gap-2 mb-8 mt-2">
                          <span className="text-4xl lg:text-5xl font-black text-slate-900 tracking-tighter">{pack.sparks.toLocaleString()}</span>
                          <span className="text-amber-500 font-bold text-xl">⚡</span>
                        </div>
                        
                        <div className="mt-auto pt-6 border-t border-slate-100">
                          <p className="text-slate-500 text-xs mb-4 font-medium">You pay <strong className="text-slate-900 text-sm font-bold ml-1">${pack.usdPrice}/mo</strong> <span className="text-slate-400">(₹{pack.price.toLocaleString()}/mo)</span></p>
                          <button
                            onClick={() => handleBuySparks(pack.id)}
                            disabled={loading}
                            className={`w-full py-3.5 rounded-xl font-bold transition-all shadow-sm text-sm
                              ${pack.popular 
                                ? 'bg-slate-900 hover:bg-slate-800 text-white shadow-slate-900/20' 
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 shadow-transparent'
                              } disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            {loading ? 'Processing...' : 'Buy Pack'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'referrals' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="text-center mb-8 mt-4">
                  <div className="inline-flex items-center justify-center w-12 h-12 bg-emerald-100 text-emerald-600 rounded-xl mb-4 shadow-inner border border-emerald-200">
                    <Gift className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl md:text-2xl font-black text-slate-900 mb-2 tracking-tight">Invite Friends, Earn Sparks ⚡</h2>
                  <p className="text-slate-500 max-w-sm mx-auto text-sm">Give your friends a 500 Spark bonus when they join, and you'll get 1,000 Sparks for free!</p>
                </div>

                <div className="max-w-xl mx-auto bg-white rounded-3xl p-6 shadow-sm border border-slate-200/60 text-center relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-400 to-teal-500"></div>
                  
                  <h3 className="text-base font-bold text-slate-900 mb-1 mt-2">Your Unique Referral Code</h3>
                  <p className="text-slate-500 text-xs mb-6">Share this code with creators. They must enter it during sign-up.</p>
                  
                  <div className="flex items-center justify-center gap-3 mb-6">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl px-5 py-3 font-mono text-xl font-black text-slate-700 tracking-widest">
                      {userReferralCode || 'GENERATING...'}
                    </div>
                    <button 
                      onClick={() => {
                        const link = `${window.location.origin}/register?ref=${userReferralCode}`;
                        navigator.clipboard.writeText(link);
                        setSuccessMsg('Referral link copied to clipboard!');
                        setTimeout(() => setSuccessMsg(''), 3000);
                      }}
                      className="p-3 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-xl transition-colors border border-emerald-200"
                      title="Copy Code"
                    >
                      <Copy className="w-5 h-5" />
                    </button>
                  </div>
                  
                  <div className="bg-slate-50 rounded-2xl p-5 text-left text-xs text-slate-600">
                    <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" /> How it works
                    </h4>
                    <ul className="space-y-1.5 list-disc list-inside marker:text-emerald-500">
                      <li>Your friend signs up using your exact referral code.</li>
                      <li>They instantly get a 500 Spark referral bonus!</li>
                      <li>You instantly get a 1,000 Spark bonus deposited to your account!</li>
                      <li>No limits. Invite as many friends as you want.</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {showLowBalanceModal && (
              <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl relative animate-in zoom-in-95 duration-200 border border-slate-100 overflow-hidden text-center">
                  <div className="absolute top-0 inset-x-0 h-24 bg-gradient-to-b from-amber-50 to-transparent pointer-events-none"></div>
                  
                  <div className="relative z-10">
                    <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-orange-500/30 border border-orange-400/50">
                      <Sparkles className="w-8 h-8 text-white" />
                    </div>
                    
                    <h3 className="text-xl font-black text-slate-900 mb-2 tracking-tight">Need More Sparks?</h3>
                    <p className="text-slate-500 mb-6 text-sm leading-relaxed">
                      You need <strong className="text-slate-800">{pendingAction?.sparks} Sparks</strong> to run "{pendingAction?.name}". Your balance is currently <strong className="text-amber-600">{sparkBalance} Sparks</strong>.
                    </p>
                    
                    <div className="flex flex-col gap-2">
                      <button 
                        onClick={() => {
                          setShowLowBalanceModal(false);
                          setActiveTab('store');
                        }}
                        className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-base transition-all shadow-lg shadow-blue-500/30 hover:scale-[1.02] active:scale-[0.98]"
                      >
                        Top-up Sparks Now ⚡
                      </button>
                      <button 
                        onClick={() => setShowLowBalanceModal(false)}
                        className="w-full py-2.5 bg-transparent hover:bg-slate-50 text-slate-500 hover:text-slate-700 rounded-xl font-bold text-xs transition-colors"
                      >
                        Maybe Later
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  );
}
