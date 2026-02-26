import React, { useState, useEffect, useMemo } from 'react';
import { User, Job } from '../../types';
import { Clock, AlertCircle, CheckCircle2, XCircle, Search, Filter, LayoutGrid, ArrowUp, ArrowDown, ArrowUpDown, Box, Wrench, CheckSquare, Loader2, Calendar, Building, UserCircle, ChevronLeft } from 'lucide-react';
import { STATUS_COLORS, DEPARTMENTS } from '../../constants';
import { formatDate } from '../../utils';

export const JobList: React.FC<{ user: User | null; defaultTab: 'active' | 'pending' | 'closed' | 'cancelled'; onJobClick: (id: string) => void; jobs: Job[]; loading: boolean; onRefresh: () => void }> = ({ user, defaultTab, onJobClick, jobs, loading, onRefresh }) => {
    const [tab, setTab] = useState<'active' | 'pending' | 'closed' | 'cancelled'>(defaultTab);
    const [scorecardFilter, setScorecardFilter] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [deptFilter, setDeptFilter] = useState<string>('all');
    const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' }>({ key: 'date', direction: 'desc' });
    
    // Sync internal tab state with prop change
    useEffect(() => {
      setTab(defaultTab);
      setScorecardFilter(null); // Reset filter when switching main tabs
    }, [defaultTab]);
  
    // Determine permissions
    const canFilterDept = useMemo(() => {
      if (!user) return false;
      // Check for privileged roles
      return ['Admin', 'Manager', 'Approver', 'Dispatcher'].some(role => user.role.includes(role));
    }, [user]);
  
    // Initialize filter based on permission
    useEffect(() => {
      if (user) {
        if (['Admin', 'Manager', 'Approver', 'Dispatcher'].some(role => user.role.includes(role))) {
          setDeptFilter('all');
        } else {
          setDeptFilter(user.dept);
        }
      }
    }, [user]);
  
    const filteredJobs = useMemo(() => {
      let filtered = jobs;
      
      // 1. Department Filter Logic
      if (canFilterDept) {
         // If user is privileged, they can see 'all' or specific dept
         if (deptFilter !== 'all') {
            filtered = filtered.filter(j => j.dept === deptFilter);
         }
      } else if (user) {
         // Regular users can ONLY see their own department
         filtered = filtered.filter(j => j.dept === user.dept);
      }
  
      // 2. Search
      if (search) {
         const lower = search.toLowerCase();
         filtered = filtered.filter(j => j.id.toLowerCase().includes(lower) || j.desc.toLowerCase().includes(lower) || j.sender.toLowerCase().includes(lower));
      }
  
      // 3. Filter by Tab
      if (tab === 'active') {
         filtered = filtered.filter(j => j.status.includes('ระหว่าง') || (j.status.includes('อนุมัติ') && !j.status.includes('ปิด')));
         // 4. Sub-filter by Scorecard
         if (scorecardFilter) {
            filtered = filtered.filter(j => j.pendingType?.includes(scorecardFilter));
         }
      } else if (tab === 'pending') {
         filtered = filtered.filter(j => j.status.includes('ขออนุมัติ') || j.status.includes('รออนุมัติ'));
      } else if (tab === 'closed') {
         filtered = filtered.filter(j => j.status === 'ปิดงาน' || j.status.includes('เสร็จสิ้น'));
      } else if (tab === 'cancelled') {
         filtered = filtered.filter(j => j.status.includes('ยกเลิก'));
      }
  
      // 5. Sort
      if (sortConfig) {
         filtered = [...filtered].sort((a, b) => {
            let aValue: any = a[sortConfig.key as keyof Job];
            let bValue: any = b[sortConfig.key as keyof Job];
  
            // Handle special columns
            if (sortConfig.key === 'responsible') {
               aValue = a.responsible?.name || '';
               bValue = b.responsible?.name || '';
            } else if (sortConfig.key === 'approver') {
               aValue = a.approver?.name || '';
               bValue = b.approver?.name || '';
            } else if (sortConfig.key === 'duration') {
               aValue = parseFloat(a.duration) || 0;
               bValue = parseFloat(b.duration) || 0;
               return sortConfig.direction === 'asc' ? aValue - bValue : bValue - aValue;
            } else if (sortConfig.key === 'date' || sortConfig.key === 'closeDate') {
               // Use timestamp for date comparison
               aValue = new Date(aValue || 0).getTime();
               bValue = new Date(bValue || 0).getTime();
               return sortConfig.direction === 'asc' ? aValue - bValue : bValue - aValue;
            }
  
            // Default String comparison (Status, Desc, ID, etc.)
            const strA = String(aValue || '').toLowerCase();
            const strB = String(bValue || '').toLowerCase();
            
            if (sortConfig.direction === 'asc') {
               return strA.localeCompare(strB, 'th');
            } else {
               return strB.localeCompare(strA, 'th');
            }
         });
      }
  
      return filtered;
    }, [jobs, user, tab, scorecardFilter, search, sortConfig, deptFilter, canFilterDept]);
  
    const scorecardCounts = useMemo(() => {
       let contextJobs = jobs;
       
       // Apply the same department context logic
       if (canFilterDept) {
          if (deptFilter !== 'all') {
             contextJobs = contextJobs.filter(j => j.dept === deptFilter);
          }
       } else if (user) {
          contextJobs = contextJobs.filter(j => j.dept === user.dept);
       }
       
       const activeJobs = contextJobs.filter(j => j.status.includes('ระหว่าง'));
       const counts: Record<string, number> = {};
       ['ตรวจสอบ', 'อะไหล่', 'รอ', 'ดำเนินการ', 'ปิดงาน'].forEach(key => {
          counts[key] = activeJobs.filter(j => (j.pendingType || '').includes(key)).length;
       });
       return counts;
    }, [jobs, user, deptFilter, canFilterDept]);
  
    const handleSort = (key: string) => {
       setSortConfig(current => ({
          key,
          direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
       }));
    };
  
    const SortHeader = ({ label, sortKey, className }: { label: string, sortKey: string, className?: string }) => (
      <th 
        className={`p-4 cursor-pointer hover:bg-slate-100 transition select-none group ${className || ''}`}
        onClick={() => handleSort(sortKey)}
      >
         <div className={`flex items-center gap-1 ${className?.includes('text-center') ? 'justify-center' : ''}`}>
            {label}
            {sortConfig.key === sortKey ? (
               sortConfig.direction === 'asc' ? <ArrowUp size={14} className="text-indigo-600"/> : <ArrowDown size={14} className="text-indigo-600"/>
            ) : (
               <ArrowUpDown size={14} className="text-slate-300 opacity-0 group-hover:opacity-100"/>
            )}
         </div>
      </th>
    );
  
    const ScoreCard = ({ title, icon: Icon, color, filterKey }: any) => {
       const count = scorecardCounts[filterKey] || 0;
       const isSelected = scorecardFilter === filterKey;
       
       const themes: any = {
          blue: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', iconBg: 'bg-blue-100', iconText: 'text-blue-600' },
          orange: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', iconBg: 'bg-orange-100', iconText: 'text-orange-600' },
          yellow: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200', iconBg: 'bg-yellow-100', iconText: 'text-yellow-600' },
          cyan: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200', iconBg: 'bg-cyan-100', iconText: 'text-cyan-600' },
          green: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', iconBg: 'bg-emerald-100', iconText: 'text-emerald-600' },
       };

       const theme = themes[color];
       
       return (
          <div 
             onClick={() => setScorecardFilter(isSelected ? null : filterKey)}
             className={`px-3 py-2 rounded-lg border transition-all duration-200 cursor-pointer group flex items-center justify-between select-none
                ${isSelected 
                   ? `${theme.bg} ${theme.border} ${theme.text} ring-1 ring-offset-0` 
                   : `bg-white border-slate-100 hover:border-slate-300`
                }
             `}
          >
             <div className="flex items-center gap-2 min-w-0">
                <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0
                   ${isSelected ? 'bg-white' : theme.iconBg} ${theme.iconText}
                `}>
                   <Icon size={14} strokeWidth={2.5} />
                </div>
                <div className="min-w-0">
                   <p className={`text-[10px] font-bold uppercase tracking-tight truncate ${isSelected ? theme.text : 'text-slate-400'}`}>{title}</p>
                   <p className={`text-lg font-bold font-num leading-none ${isSelected ? theme.text : 'text-slate-700'}`}>{count} <span className="text-[10px] font-medium opacity-60">งาน</span></p>
                </div>
             </div>
          </div>
       );
    };
  
    const currentTabInfo = {
       'active': { title: 'งานปัจจุบัน', desc: 'รายการงานที่อยู่ระหว่างดำเนินการ' },
       'pending': { title: 'งานรออนุมัติ', desc: 'รายการงานที่รอการอนุมัติหรือตรวจสอบ' },
       'closed': { title: 'ประวัติงานเสร็จ', desc: 'รายการงานที่ดำเนินการเสร็จสิ้นแล้ว' },
       'cancelled': { title: 'งานยกเลิก', desc: 'รายการงานที่ถูกยกเลิก' }
    }[tab];
  
    return (
      <div className="space-y-6 animate-slide-up" key={tab}>
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
          <div className="flex items-center gap-3">
             <h2 className="text-xl font-bold text-slate-800">{currentTabInfo.title}</h2>
             <span className="bg-indigo-50 text-indigo-600 text-[10px] font-bold px-2 py-0.5 rounded-md border border-indigo-100">{filteredJobs.length} งาน</span>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-2 w-full lg:flex-1 lg:justify-end items-center">
             {canFilterDept && (
               <div className="flex items-center p-0.5 bg-slate-100/50 border border-slate-200 rounded-lg overflow-x-auto max-w-full scrollbar-hide">
                  <button 
                     onClick={() => setDeptFilter('all')}
                     className={`px-3 py-1 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap ${deptFilter === 'all' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                     ทั้งหมด
                  </button>
                  {DEPARTMENTS.map(d => (
                     <button 
                        key={d}
                        onClick={() => setDeptFilter(d)}
                        className={`px-3 py-1 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap ${deptFilter === d ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                     >
                        {d}
                     </button>
                  ))}
               </div>
             )}
             <div className="relative w-full sm:w-48 shrink-0">
                <Search className="absolute left-2.5 top-2 text-slate-400" size={14} />
                <input 
                   type="text" 
                   placeholder="ค้นหา..." 
                   value={search}
                   onChange={e => setSearch(e.target.value)}
                   className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg outline-none text-xs shadow-sm focus:ring-1 focus:ring-indigo-500"
                />
             </div>
          </div>
        </div>
  
        {/* Internal Tabs */}
        <div className="overflow-x-auto pb-1 scrollbar-hide md:hidden">
           <div className="flex space-x-2">
              {[
                 { id: 'active', label: 'งานปัจจุบัน', icon: Clock, color: 'text-yellow-600' },
                 { id: 'pending', label: 'รออนุมัติ', icon: AlertCircle, color: 'text-purple-600' },
                 { id: 'closed', label: 'งานเสร็จ', icon: CheckCircle2, color: 'text-green-600' },
                 { id: 'cancelled', label: 'ยกเลิก', icon: XCircle, color: 'text-red-600' }
              ].map(t => (
                 <button 
                    key={t.id}
                    onClick={() => { setTab(t.id as any); setScorecardFilter(null); }}
                    className={`flex items-center px-4 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap
                       ${tab === t.id ? 'bg-indigo-600 text-white shadow-md' : 'bg-white text-slate-500 hover:bg-indigo-50 hover:text-indigo-600'}
                    `}
                 >
                    <t.icon size={16} className={`mr-2 ${tab === t.id ? 'text-white' : t.color}`} />
                    {t.label}
                 </button>
              ))}
           </div>
        </div>
  
        {/* Scorecards */}
        {tab === 'active' && (
           <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              <ScoreCard title="ตรวจสอบ" icon={Search} color="blue" filterKey="ตรวจสอบ" />
              <ScoreCard title="อะไหล่" icon={Box} color="orange" filterKey="อะไหล่" />
              <ScoreCard title="รอ" icon={Clock} color="yellow" filterKey="รอ" />
              <ScoreCard title="ดำเนินการ" icon={Wrench} color="cyan" filterKey="ดำเนินการ" />
              <ScoreCard title="ปิดงาน" icon={CheckSquare} color="green" filterKey="ปิดงาน" />
           </div>
        )}
  
        {/* Table / Ticket View */}
        {tab === 'pending' ? (
           <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {loading && jobs.length === 0 ? (
                 <div className="col-span-full flex justify-center py-12"><Loader2 className="animate-spin text-indigo-600" size={24} /></div>
              ) : filteredJobs.length === 0 ? (
                 <div className="col-span-full text-center py-12 text-slate-400 italic bg-white rounded-xl border border-dashed border-slate-200">ไม่พบข้อมูลงานรออนุมัติ</div>
              ) : filteredJobs.map(job => (
                 <div 
                    key={job.id} 
                    onClick={() => onJobClick(job.id)}
                    className="bg-white rounded-xl border border-slate-200 p-4 hover:shadow-md hover:border-indigo-300 transition-all cursor-pointer group flex flex-col h-full relative overflow-hidden"
                 >
                    {/* Status accent line */}
                    <div className={`absolute top-0 left-0 w-full h-1 ${job.status.includes('ยกเลิก') ? 'bg-red-500' : 'bg-purple-500'}`}></div>
                    
                    <div className="flex justify-between items-start mb-3">
                       <span className="font-bold text-indigo-700 font-num text-sm bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">{job.id}</span>
                       <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${STATUS_COLORS[job.status] || STATUS_COLORS['default']}`}>
                          {job.status}
                       </span>
                    </div>
                    
                    <h3 className="font-bold text-slate-800 text-sm mb-2 line-clamp-2 leading-tight flex-1" title={job.desc}>{job.desc}</h3>
                    
                    <div className="space-y-2 mt-auto pt-3 border-t border-slate-100">
                       <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <div className="flex items-center gap-1.5"><Building size={12} className="text-slate-400"/> <span className="truncate max-w-[100px]" title={job.sender}>{job.sender}</span></div>
                          <div className="flex items-center gap-1.5 font-num"><Calendar size={12} className="text-slate-400"/> {formatDate(job.date)}</div>
                       </div>
                       
                       <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-100">
                          <div className="flex items-center gap-2">
                             {job.responsible.avatar ? (
                                <img src={job.responsible.avatar} className="w-6 h-6 rounded-full object-cover border border-white shadow-sm"/>
                             ) : (
                                <div className="w-6 h-6 bg-indigo-100 text-indigo-500 rounded-full flex items-center justify-center"><UserCircle size={14}/></div>
                             )}
                             <div className="flex flex-col">
                                <span className="text-[10px] font-bold text-slate-400 uppercase leading-none mb-0.5">ผู้รับผิดชอบ</span>
                                <span className="text-xs font-medium text-slate-700 truncate max-w-[100px]" title={job.responsible.name}>{job.responsible.name}</span>
                             </div>
                          </div>
                          <div className="w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-300 group-hover:text-indigo-500 group-hover:border-indigo-200 transition-colors">
                             <ChevronLeft size={14} className="rotate-180" />
                          </div>
                       </div>
                    </div>
                 </div>
              ))}
           </div>
        ) : (
           <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
             <div className="overflow-x-auto">
               <table className="w-full text-left text-xs text-slate-600 whitespace-nowrap">
                 <thead className="bg-slate-50/50 border-b border-slate-200 text-[10px] uppercase font-bold text-slate-400">
                   <tr>
                     <SortHeader label="เลขงาน" sortKey="id" className="pl-4 sticky left-0 bg-slate-50/50 z-10" />
                     <SortHeader label="รายละเอียด" sortKey="desc" />
                     {tab === 'active' && <SortHeader label="สถานะย่อย" sortKey="pendingType" />}
                     <SortHeader label="วันที่รับ" sortKey="date" />
                     <SortHeader label="ระยะเวลา" sortKey="duration" className="text-center" />
                     <SortHeader label="ผู้ส่ง" sortKey="sender" />
                     <SortHeader label="ผู้รับผิดชอบ" sortKey="responsible" />
                     <SortHeader label="สถานะ" sortKey="status" className="text-center" />
                     {tab === 'closed' && <SortHeader label="วันที่ปิด" sortKey="closeDate" />}
                     <th className="p-3"></th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-100">
                   {loading && jobs.length === 0 ? (
                     <tr><td colSpan={10} className="p-8 text-center"><Loader2 className="animate-spin inline text-indigo-600" size={20} /></td></tr>
                   ) : filteredJobs.length === 0 ? (
                      <tr><td colSpan={10} className="p-8 text-center text-slate-400 italic">ไม่พบข้อมูล</td></tr>
                   ) : filteredJobs.map((job) => (
                     <tr key={job.id} className="hover:bg-slate-50 transition cursor-pointer group" onClick={() => onJobClick(job.id)}>
                       <td className="p-3 pl-4 sticky left-0 bg-white group-hover:bg-slate-50 z-10 border-r border-transparent group-hover:border-slate-100">
                          <span className="font-bold text-indigo-600 font-num">{job.id}</span>
                       </td>
                       <td className="p-3 max-w-xs truncate font-medium text-slate-700">{job.desc}</td>
                       
                       {tab === 'active' && (
                          <td className="p-3">
                             <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                                {job.pendingType || '-'}
                             </span>
                          </td>
                       )}
     
                       <td className="p-3 font-num text-slate-400">
                          <div className="flex items-center gap-1"><Calendar size={10}/> {formatDate(job.date)}</div>
                       </td>
                       <td className="p-3 text-center font-num text-slate-500">{job.duration} ด.</td>
                       <td className="p-3">
                          <div className="flex items-center gap-1 text-slate-500"><Building size={10} className="text-slate-300"/> {job.sender}</div>
                       </td>
                       <td className="p-3">
                         <div className="flex items-center gap-1.5">
                           {job.responsible.avatar ? <img src={job.responsible.avatar} className="w-5 h-5 rounded-full object-cover"/> : <div className="w-5 h-5 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center"><UserCircle size={12}/></div>}
                           <span className="truncate max-w-[100px] text-slate-600">{job.responsible.name}</span>
                         </div>
                       </td>
                       <td className="p-3 text-center">
                         <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_COLORS[job.status] || STATUS_COLORS['default']}`}>
                           {job.status}
                         </span>
                       </td>
                       {tab === 'closed' && (
                          <td className="p-3 font-num text-slate-400">{formatDate(job.closeDate)}</td>
                       )}
                       <td className="p-3 text-slate-300">
                          <ChevronLeft size={14} className="rotate-180 opacity-0 group-hover:opacity-100 transition-opacity" />
                       </td>
                     </tr>
                   ))}
                 </tbody>
               </table>
             </div>
           </div>
        )}
      </div>
    );
};
