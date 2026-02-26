import React from 'react';

interface StatCardProps {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  gradient: string;
}

export const StatCard: React.FC<StatCardProps> = ({ title, value, icon, gradient }) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between relative overflow-hidden group hover:shadow-md transition-all duration-300">
      <div className="relative z-10">
        <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
        <h3 className="text-3xl font-bold text-slate-800 tracking-tight">{value} <span className="text-sm font-medium text-slate-400 ml-1">งาน</span></h3>
      </div>
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-lg ${gradient} group-hover:scale-110 transition-transform duration-300`}>
        {React.cloneElement(icon as React.ReactElement, { size: 24 })}
      </div>
      <div className={`absolute -right-6 -bottom-6 w-24 h-24 rounded-full opacity-10 ${gradient}`}></div>
    </div>
  );
};
