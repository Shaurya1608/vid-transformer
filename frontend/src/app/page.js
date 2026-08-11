import Link from 'next/link';

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] text-center px-4">
      <div className="inline-block px-4 py-1.5 mb-6 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-sm font-semibold tracking-wide uppercase">
        Agency Platform
      </div>
      <h1 className="text-5xl md:text-6xl font-extrabold mb-6 text-slate-900 tracking-tight">
        Scale your team, <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">earn together.</span>
      </h1>
      <p className="text-slate-600 text-lg md:text-xl mb-10 max-w-2xl mx-auto leading-relaxed">
        The simplest way for agencies to onboard employees and automatically earn a 10% commission on every token purchase.
      </p>
      
      <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
        <Link 
          href="/login" 
          className="px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition-all shadow-lg shadow-blue-500/30 transform hover:-translate-y-0.5"
        >
          Sign In
        </Link>
        <Link 
          href="/register" 
          className="px-8 py-3.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl font-semibold transition-all shadow-sm hover:shadow transform hover:-translate-y-0.5"
        >
          Create Account
        </Link>
      </div>
    </div>
  );
}
