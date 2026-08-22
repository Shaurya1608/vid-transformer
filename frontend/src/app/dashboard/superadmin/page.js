"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';
import { Users, Building2, Zap, Shield, Trophy, Medal, Gift, X, LogOut, Activity, FolderOpen } from 'lucide-react';

export default function SuperadminDashboard() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  
  // Reward Modal State
  const [isRewardModalOpen, setIsRewardModalOpen] = useState(false);
  const [selectedEntity, setSelectedEntity] = useState(null);
  const [rewardTargetType, setRewardTargetType] = useState('employee'); // 'employee' or 'agency'
  const [sparkAmount, setSparkAmount] = useState('');
  const [reason, setReason] = useState('');
  const [rewardLoading, setRewardLoading] = useState(false);
  const [rewardError, setRewardError] = useState('');
  const [rewardSuccess, setRewardSuccess] = useState('');

  // Directory State
  const [agenciesList, setAgenciesList] = useState([]);
  const [isAgenciesLoading, setIsAgenciesLoading] = useState(false);
  const [isEmployeesModalOpen, setIsEmployeesModalOpen] = useState(false);
  const [agencyEmployees, setAgencyEmployees] = useState([]);
  const [isEmployeesLoading, setIsEmployeesLoading] = useState(false);
  const [selectedAgencyForEmployees, setSelectedAgencyForEmployees] = useState(null);

  const fetchDashboardData = async () => {
    try {
      const response = await fetchApi('/superadmin/dashboard');
      setData(response);
      setLoading(false);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
      setLoading(false);
      if (err.status === 401 || err.status === 403) {
        router.push('/superadmin/login');
      }
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    if (!token || !userStr) {
      router.push('/superadmin/login');
      return;
    }
    
    const user = JSON.parse(userStr);
    if (user.role === 'USER') {
      router.push('/dashboard/user');
      return;
    } else if (user.role === 'AGENCY') {
      router.push('/dashboard/agency');
      return;
    }

    fetchDashboardData();
  }, [router]);

  useEffect(() => {
    if (activeTab === 'directory' && agenciesList.length === 0) {
      fetchAgenciesList();
    }
  }, [activeTab]);

  const fetchAgenciesList = async () => {
    setIsAgenciesLoading(true);
    try {
      const response = await fetchApi('/superadmin/agencies');
      setAgenciesList(response);
    } catch (err) {
      console.error(err);
    }
    setIsAgenciesLoading(false);
  };

  const openEmployeesModal = async (agency) => {
    setSelectedAgencyForEmployees(agency);
    setIsEmployeesModalOpen(true);
    setIsEmployeesLoading(true);
    setAgencyEmployees([]);
    try {
      const response = await fetchApi(`/superadmin/agencies/${agency._id}/employees`);
      setAgencyEmployees(response);
    } catch (err) {
      console.error(err);
    }
    setIsEmployeesLoading(false);
  };

  const closeEmployeesModal = () => {
    setIsEmployeesModalOpen(false);
    setSelectedAgencyForEmployees(null);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/superadmin/login');
  };

  const openRewardModal = (entity, type) => {
    setSelectedEntity(entity);
    setRewardTargetType(type);
    setSparkAmount(type === 'agency' ? '500' : '100');
    setReason('Top Performer');
    setRewardError('');
    setRewardSuccess('');
    setIsRewardModalOpen(true);
  };

  const closeRewardModal = () => {
    setIsRewardModalOpen(false);
    setSelectedEntity(null);
  };

  const handleSendReward = async (e) => {
    e.preventDefault();
    setRewardLoading(true);
    setRewardError('');
    setRewardSuccess('');

    try {
      const endpoint = rewardTargetType === 'agency' ? '/superadmin/reward-agency' : '/superadmin/reward-employee';
      const bodyPayload = rewardTargetType === 'agency' 
        ? { agencyId: selectedEntity._id, sparkAmount: parseInt(sparkAmount), reason }
        : { userId: selectedEntity._id, sparkAmount: parseInt(sparkAmount), reason };

      await fetchApi(endpoint, {
        method: 'POST',
        body: JSON.stringify(bodyPayload)
      });
      
      setRewardSuccess(`Successfully sent ${sparkAmount} Sparks ⚡ to ${selectedEntity.name}!`);
      setRewardLoading(false);
      fetchDashboardData();
      setTimeout(() => closeRewardModal(), 2000);
    } catch (err) {
      setRewardError(err.message || 'Failed to send reward');
      setRewardLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-red-100 text-center max-w-sm">
          <div className="w-12 h-12 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-3">
            <Shield className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">Access Denied</h2>
          <p className="text-sm text-slate-500 mb-5">{error}</p>
          <button onClick={handleLogout} className="bg-slate-900 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors">
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  const getRankIcon = (index) => {
    if (index === 0) return <Trophy className="w-5 h-5 text-amber-500" />;
    if (index === 1) return <Medal className="w-5 h-5 text-slate-400" />;
    if (index === 2) return <Medal className="w-5 h-5 text-amber-700" />;
    return <span className="text-slate-500 font-bold w-5 h-5 flex items-center justify-center text-xs">#{index + 1}</span>;
  };

  const getRankStyle = (index) => {
    if (index === 0) return 'bg-amber-50/50 border-amber-200/60 shadow-sm shadow-amber-100/50';
    if (index === 1) return 'bg-slate-50 border-slate-200/60';
    if (index === 2) return 'bg-orange-50/50 border-orange-200/60';
    return 'bg-white border-slate-100';
  };

  return (
    <div className="h-[100dvh] w-full bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 p-2 md:p-4 lg:p-5 overflow-hidden flex items-center justify-center font-sans selection:bg-blue-200 selection:text-blue-900">
      <div className="flex flex-col md:flex-row w-full h-full max-w-[1920px] bg-[#f8fafc] rounded-[2rem] shadow-2xl shadow-blue-900/10 border border-white/60 overflow-hidden relative transform-gpu">
        
        {/* Sidebar */}
        <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-slate-200/60 flex flex-col justify-between flex-shrink-0 relative z-20 h-auto md:h-full">
          <div className="p-4 md:p-5">
            <div className="flex items-center justify-between mb-4 md:mb-8">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-lg flex items-center justify-center shadow-md shadow-indigo-500/20 shrink-0">
                  <Shield className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-lg font-extrabold text-slate-900 tracking-tight leading-none truncate">System</h1>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Superadmin</p>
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
                { id: 'overview', label: 'Platform Stats', icon: Activity },
                { id: 'directory', label: 'Agencies Directory', icon: FolderOpen },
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
            {activeTab === 'overview' && (
              <div className="animate-in fade-in duration-500">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
                <div>
                  <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">Ecosystem Overview</h2>
                  <p className="text-slate-500 mt-1 text-sm font-medium">Global metrics across all agencies and users.</p>
                </div>
              </div>

              {/* Stats Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white border border-slate-200/60 rounded-[1.5rem] p-6 shadow-sm relative overflow-hidden group hover:border-blue-200 hover:shadow-md transition-all">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full blur-2xl pointer-events-none group-hover:bg-blue-100 transition-colors"></div>
                  <div className="flex items-center gap-4 relative z-10">
                    <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center border border-blue-100">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Total Agencies</p>
                      <p className="text-3xl font-black text-slate-900">{data.totalAgencies}</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white border border-slate-200/60 rounded-[1.5rem] p-6 shadow-sm relative overflow-hidden group hover:border-indigo-200 hover:shadow-md transition-all">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full blur-2xl pointer-events-none group-hover:bg-indigo-100 transition-colors"></div>
                  <div className="flex items-center gap-4 relative z-10">
                    <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center border border-indigo-100">
                      <Users className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Total Employees</p>
                      <p className="text-3xl font-black text-slate-900">{data.totalEmployees}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/60 rounded-[1.5rem] p-6 shadow-sm relative overflow-hidden group hover:border-violet-200 hover:shadow-md transition-all">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-violet-50 rounded-full blur-2xl pointer-events-none group-hover:bg-violet-100 transition-colors"></div>
                  <div className="flex items-center gap-4 relative z-10">
                    <div className="w-12 h-12 bg-violet-50 text-violet-600 rounded-xl flex items-center justify-center border border-violet-100">
                      <Zap className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Total Sparks ⚡ Used</p>
                      <p className="text-3xl font-black text-slate-900">
                        {data.topEmployees.reduce((sum, e) => sum + (e.sparksUsed || 0), 0).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
                
                {/* Top Agencies */}
                <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-slate-200/60">
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-50 text-blue-600 rounded-lg border border-blue-100">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">Top Agencies</h3>
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 uppercase tracking-wider">By Team Size</span>
                  </div>
                  
                  <div className="space-y-3">
                    {data.topAgencies.map((agency, index) => (
                      <div 
                        key={agency._id} 
                        className={`p-4 rounded-xl border flex items-center justify-between transition-all hover:-translate-y-0.5 ${getRankStyle(index).replace('amber', 'blue').replace('orange', 'indigo')}`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="flex-shrink-0 w-8 flex justify-center">
                            {index === 0 ? <Trophy className="w-5 h-5 text-blue-500" /> : 
                             index === 1 ? <Medal className="w-5 h-5 text-slate-400" /> : 
                             index === 2 ? <Medal className="w-5 h-5 text-indigo-400" /> : 
                             <span className="text-slate-500 font-bold w-5 h-5 flex items-center justify-center text-xs">#{index + 1}</span>}
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-900 flex items-center gap-2">
                              {agency.name}
                              {index === 0 && <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-gradient-to-r from-blue-500 to-indigo-500 text-white uppercase tracking-widest shadow-sm">Top</span>}
                            </h4>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="text-xs font-semibold text-slate-500">
                                Team: <span className="text-blue-600">{agency.employeeCount}</span>
                              </span>
                            </div>
                          </div>
                        </div>
                        <div>
                          <button
                            onClick={() => openRewardModal(agency, 'agency')}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all
                              ${index < 3 
                                ? 'bg-blue-100 hover:bg-blue-200 text-blue-700 border border-blue-200' 
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'}`}
                          >
                            <Gift className="w-3.5 h-3.5" />
                            Reward
                          </button>
                        </div>
                      </div>
                    ))}
                    {data.topAgencies.length === 0 && (
                      <div className="py-8 text-center text-slate-500 text-sm">
                        No agencies found.
                      </div>
                    )}
                  </div>
                </div>

                {/* Top Employees (Sparks Economy) */}
                <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-slate-200/60">
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-amber-50 text-amber-500 rounded-lg border border-amber-100">
                        <Zap className="w-5 h-5" />
                      </div>
                      <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">Top Creators</h3>
                    </div>
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200 uppercase tracking-wider">Sparks ⚡ Leaderboard</span>
                  </div>
                  
                  <div className="space-y-3">
                    {data.topEmployees.map((user, index) => (
                      <div 
                        key={user._id} 
                        className={`p-4 rounded-xl border flex items-center justify-between transition-all hover:-translate-y-0.5 ${getRankStyle(index)}`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="flex-shrink-0 w-8 flex justify-center">
                            {getRankIcon(index)}
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-900 flex items-center gap-2">
                              {user.name}
                              {index === 0 && <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-gradient-to-r from-amber-400 to-orange-500 text-white uppercase tracking-widest shadow-sm">MVP</span>}
                            </h4>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="text-xs font-semibold text-slate-500">
                                Used: <span className="text-amber-600">{user.sparksUsed || 0} ⚡</span>
                              </span>
                              <span className="text-xs font-semibold text-slate-400">
                                Bal: {user.sparkBalance || 0} ⚡
                              </span>
                            </div>
                          </div>
                        </div>
                        <div>
                          <button
                            onClick={() => openRewardModal(user, 'employee')}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all
                              ${index < 3 
                                ? 'bg-amber-100 hover:bg-amber-200 text-amber-700 border border-amber-200' 
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'}`}
                          >
                            <Gift className="w-3.5 h-3.5" />
                            Reward
                          </button>
                        </div>
                      </div>
                    ))}
                    {data.topEmployees.length === 0 && (
                      <div className="py-8 text-center text-slate-500 text-sm">
                        No employees found.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            )}

            {activeTab === 'directory' && (
              <div className="animate-in fade-in duration-500">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
                  <div>
                    <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">Agencies Directory</h2>
                    <p className="text-slate-500 mt-1 text-sm font-medium">Browse and manage all agencies on the platform.</p>
                  </div>
                </div>

                <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200/60 overflow-hidden">
                  {isAgenciesLoading ? (
                    <div className="flex justify-center items-center p-12">
                      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {agenciesList.map((agency) => (
                        <div key={agency._id} className="p-6 hover:bg-slate-50/50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-black text-xl border border-blue-100 shadow-sm shrink-0">
                              {agency.name.charAt(0)}
                            </div>
                            <div>
                              <h4 className="text-lg font-bold text-slate-900">{agency.name}</h4>
                              <p className="text-sm text-slate-500 font-medium mb-1">{agency.email}</p>
                              <div className="flex gap-3 text-xs font-semibold">
                                <span className="text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                                  {agency.employeeCount} Employees
                                </span>
                                <span className="text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100">
                                  {agency.sparkBalance || 0} Sparks ⚡
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => openRewardModal(agency, 'agency')}
                              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded-xl transition-colors border border-slate-200 flex items-center gap-2"
                            >
                              <Gift className="w-4 h-4" />
                              Reward
                            </button>
                            <button
                              onClick={() => openEmployeesModal(agency)}
                              className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-sm rounded-xl transition-colors border border-blue-200 flex items-center gap-2"
                            >
                              <Users className="w-4 h-4" />
                              View Team
                            </button>
                          </div>
                        </div>
                      ))}
                      {agenciesList.length === 0 && (
                        <div className="p-12 text-center text-slate-500 font-medium">
                          No agencies found.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Reward Modal */}
      {isRewardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <div className="p-1.5 bg-amber-100 text-amber-600 rounded-lg">
                  <Gift className="w-5 h-5" />
                </div>
                Reward {rewardTargetType === 'agency' ? 'Agency' : 'Creator'}
              </h3>
              <button onClick={closeRewardModal} className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-2 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6">
              <div className="mb-6 flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-black text-xl shadow-sm">
                  {selectedEntity?.name.charAt(0)}
                </div>
                <div>
                  <h4 className="font-bold text-slate-900">{selectedEntity?.name}</h4>
                  <p className="text-xs text-slate-500 font-semibold">
                    {rewardTargetType === 'agency' 
                      ? `${selectedEntity?.employeeCount} Employees`
                      : `${selectedEntity?.sparksUsed || 0} Sparks Used`}
                  </p>
                </div>
              </div>

              {rewardSuccess && (
                <div className="mb-5 p-4 bg-emerald-50 border border-emerald-200/60 rounded-xl flex items-center gap-3 text-sm font-semibold text-emerald-800 shadow-sm shadow-emerald-100">
                  {rewardSuccess}
                </div>
              )}
              {rewardError && (
                <div className="mb-5 p-4 bg-red-50 border border-red-200/60 rounded-xl flex items-center gap-3 text-sm font-semibold text-red-800 shadow-sm shadow-red-100">
                  {rewardError}
                </div>
              )}

              <form onSubmit={handleSendReward} className="space-y-5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wider">Spark Amount ⚡</label>
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    {[50, 100, 250].map(amt => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setSparkAmount(amt.toString())}
                        className={`py-2 rounded-xl text-sm font-bold border transition-all ${
                          sparkAmount === amt.toString() 
                            ? 'bg-amber-50 border-amber-300 text-amber-700 shadow-sm shadow-amber-100' 
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {amt}
                      </button>
                    ))}
                  </div>
                  <input 
                    type="number" 
                    value={sparkAmount}
                    onChange={(e) => setSparkAmount(e.target.value)}
                    placeholder="Custom amount (max 1000)"
                    min="1"
                    max="1000"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all shadow-sm font-medium"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wider">Reason for Reward</label>
                  <input 
                    type="text" 
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g., Top Performer this month"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all shadow-sm font-medium"
                    required
                  />
                </div>
                
                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={closeRewardModal}
                    className="flex-1 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={rewardLoading || !sparkAmount || !reason}
                    className="flex-1 py-3.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white rounded-xl font-bold transition-all shadow-md shadow-amber-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {rewardLoading ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <Gift className="w-4 h-4" />
                        Send Sparks
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Employees Modal */}
      {isEmployeesModalOpen && selectedAgencyForEmployees && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50/50 shrink-0">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 mb-1">
                  <div className="p-1.5 bg-blue-100 text-blue-600 rounded-lg">
                    <Users className="w-5 h-5" />
                  </div>
                  {selectedAgencyForEmployees.name}&apos;s Team
                </h3>
                <p className="text-xs font-semibold text-slate-500 ml-10 uppercase tracking-wider">
                  {selectedAgencyForEmployees.employeeCount} Employees Total
                </p>
              </div>
              <button onClick={closeEmployeesModal} className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-2 rounded-lg transition-colors self-start">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              {isEmployeesLoading ? (
                <div className="flex justify-center items-center py-12">
                  <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : (
                <div className="space-y-3">
                  {agencyEmployees.map((employee) => (
                    <div key={employee._id} className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-sm border border-slate-200 shrink-0">
                          {employee.name.charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900">{employee.name}</h4>
                          <p className="text-xs text-slate-500 font-medium">{employee.email}</p>
                        </div>
                      </div>
                      <div className="flex gap-4 shrink-0">
                        <div className="text-right">
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Sparks Used</p>
                          <p className="font-bold text-slate-900">{employee.sparksUsed || 0} ⚡</p>
                        </div>
                        <div className="w-px bg-slate-200"></div>
                        <div className="text-right">
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Balance</p>
                          <p className="font-bold text-blue-600">{employee.sparkBalance || 0} ⚡</p>
                        </div>
                      </div>
                    </div>
                  ))}
                  {agencyEmployees.length === 0 && (
                    <div className="py-8 text-center text-slate-500 font-medium">
                      This agency has not hired any employees yet.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
