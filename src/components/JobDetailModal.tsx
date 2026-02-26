import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Job, JobDetail, User } from '../types';
import { Loader2, FileText, X, Calendar, UserCircle, Building, Activity, MapPin, Box, AlertTriangle, Edit3, Plus, Trash2, Save, RotateCcw, Clock } from 'lucide-react';
import { STATUS_COLORS, DEPARTMENTS } from '../constants';
import { formatDate } from '../utils';
import { ToastType } from './Toast';

export const JobDetailModal: React.FC<{ 
    jobId: string; 
    initialJob: JobDetail | null; 
    user: User | null; 
    onClose: () => void; 
    onStatusChange: () => void;
    showToast?: (message: string, type?: ToastType) => void;
}> = ({ jobId, initialJob, user, onClose, onStatusChange, showToast }) => {
    const [data, setData] = useState<JobDetail | null>(initialJob);
    const [loading, setLoading] = useState(!initialJob);
    const [detailsLoading, setDetailsLoading] = useState(!initialJob?.operations);
    const [fetchError, setFetchError] = useState(false);
    const [updating, setUpdating] = useState(false);
  
    const [activeTab, setActiveTab] = useState<'ops' | 'parts'>('parts');
    const [activePartSubTab, setActivePartSubTab] = useState<'purchase' | 'warehouse'>('purchase');
    
    // Edit state
    const [isEditing, setIsEditing] = useState(false);
    const [editData, setEditData] = useState<Partial<JobDetail>>({});
    const [saving, setSaving] = useState(false);
    const [users, setUsers] = useState<User[]>([]);

    // Operation Edit state
    const [isAddingOp, setIsAddingOp] = useState(false);
    const [editingOp, setEditingOp] = useState<any>(null);
    const [opFormData, setOpFormData] = useState<any>({
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        location: '',
        remark: '',
        workers: []
    });
    const [opSaving, setOpSaving] = useState(false);
    const [deletingOpId, setDeletingOpId] = useState<string | null>(null);

    // Parts Edit state
    const [isAddingPart, setIsAddingPart] = useState(false);
    const [editingPart, setEditingPart] = useState<any>(null);
    const [partFormData, setPartFormData] = useState<any>({
        seq: '',
        type: 'จัดซื้อ',
        date: new Date().toISOString().split('T')[0],
        vendor: '',
        approveDate: '',
        deliveryDate: '',
        invoiceNo: '',
        dueDate: '',
        totalIncVat: 0,
        totalExcVat: 0,
        itemCount: 0,
        attach: ''
    });
    const [partSaving, setPartSaving] = useState(false);
    const [deletingPartId, setDeletingPartId] = useState<string | null>(null);
    const [uploadingFile, setUploadingFile] = useState(false);

    const loadUsers = async () => {
      try {
        const res = await api.getAllUsers();
        if (res.status === 'success' && res.data) {
          setUsers(res.data);
        }
      } catch (e) {
        console.error("Failed to load users", e);
      }
    };

    const handleEditClick = () => {
      if (data) {
        setEditData({
          desc: data.desc,
          jobType: data.jobType,
          dept: data.dept,
          sender: data.sender,
          pendingType: data.pendingType,
          pendingDesc: data.pendingDesc,
          responsible: data.responsible,
          approver: data.approver
        });
        setIsEditing(true);
        if (users.length === 0) {
          loadUsers();
        }
      }
    };

    const handleSaveEdit = async () => {
      if (!data) return;
      setSaving(true);
      try {
        const payload: any = {
          desc: editData.desc,
          jobType: editData.jobType,
          dept: editData.dept,
          sender: editData.sender,
          pendingType: editData.pendingType,
          pendingDesc: editData.pendingDesc,
          responsibleId: editData.responsible?.id,
          approverId: editData.approver?.id
        };
        
        const res = await api.updateJobDetails(jobId, payload);
        if (res.status === 'success') {
          setIsEditing(false);
          await loadData();
          onStatusChange();
          if (showToast) showToast('อัปเดตรายละเอียดงานสำเร็จ');
        } else {
          if (showToast) showToast(res.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล', 'error');
          else alert(res.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล');
        }
      } catch (e) {
        if (showToast) showToast('Network Error', 'error');
        else alert('Network Error');
      } finally {
        setSaving(false);
      }
    };

    const handleAddOp = () => {
        setOpFormData({
            startDate: new Date().toISOString().split('T')[0],
            endDate: new Date().toISOString().split('T')[0],
            location: '',
            remark: '',
            workers: []
        });
        setEditingOp(null);
        setIsAddingOp(true);
        if (users.length === 0) loadUsers();
    };

    const handleEditOp = (op: any) => {
        setOpFormData({
            id: op.id,
            startDate: op.startDate ? op.startDate.split('T')[0] : new Date().toISOString().split('T')[0],
            endDate: op.endDate ? op.endDate.split('T')[0] : (op.startDate ? op.startDate.split('T')[0] : new Date().toISOString().split('T')[0]),
            location: op.location || '',
            remark: op.remark || op.detail || '',
            workers: op.workers || []
        });
        setEditingOp(op);
        setIsAddingOp(true);
        if (users.length === 0) loadUsers();
    };

    const handleSaveOp = async () => {
        if (!jobId) {
            alert('ไม่พบรหัสงาน (Job ID)');
            return;
        }
        if (!opFormData.startDate || !opFormData.location) {
            alert('กรุณากรอกข้อมูลวันที่และสถานที่');
            return;
        }
        
        setOpSaving(true);
        try {
            // Ensure all required fields for the backend
            const payload = {
                ...opFormData,
                jobId: jobId, // Include jobId in the payload as well
                endDate: opFormData.endDate || opFormData.startDate
            };
            
            const res = await api.saveOperation(jobId, payload);
            if (res.status === 'success') {
                setIsAddingOp(false);
                setEditingOp(null);
                // Refresh data to show new operation
                await loadData(true);
                // If onStatusChange is provided, call it to refresh the main list
                if (onStatusChange) onStatusChange();
                if (showToast) showToast(editingOp ? 'แก้ไขข้อมูลการปฏิบัติงานสำเร็จ' : 'บันทึกข้อมูลการปฏิบัติงานสำเร็จ');
            } else {
                if (showToast) showToast(res.message || 'บันทึกไม่สำเร็จ', 'error');
                else alert(res.message || 'บันทึกไม่สำเร็จ: ' + (res.status || 'Unknown Error'));
            }
        } catch (e) {
            console.error("Save Operation Error:", e);
            if (showToast) showToast('เกิดข้อผิดพลาดในการเชื่อมต่อ', 'error');
            else alert('เกิดข้อผิดพลาดในการเชื่อมต่อ: ' + (e instanceof Error ? e.message : 'Unknown Error'));
        } finally {
            setOpSaving(false);
        }
    };

    const handleDeleteOp = async (opId: string) => {
        console.log("handleDeleteOp triggered for ID:", opId);
        if (!opId) {
            alert('ไม่พบรหัสการปฏิบัติงาน (Operation ID)');
            setDeletingOpId(null);
            return;
        }

        try {
            setOpSaving(true);
            console.log("Sending delete request to API for ID:", opId);
            const res = await api.deleteOperation(opId);
            console.log("Delete API response:", res);
            
            if (res.status === 'success') {
                // Refresh local data
                await loadData(true);
                // Refresh global data
                if (onStatusChange) onStatusChange();
                setDeletingOpId(null);
                if (showToast) showToast('ลบข้อมูลการปฏิบัติงานสำเร็จ');
            } else {
                if (showToast) showToast(res.message || 'ลบไม่สำเร็จ', 'error');
                else alert('ลบไม่สำเร็จ: ' + (res.message || 'Unknown error'));
                setDeletingOpId(null);
            }
        } catch (e) {
            console.error("Delete Operation Error:", e);
            if (showToast) showToast('เกิดข้อผิดพลาดในการเชื่อมต่อ', 'error');
            else alert('เกิดข้อผิดพลาดในการเชื่อมต่อ: ' + (e instanceof Error ? e.message : 'Unknown Error'));
            setDeletingOpId(null);
        } finally {
            setOpSaving(false);
        }
    };

    const handleAddPart = () => {
        setPartFormData({
            seq: (data?.parts?.length || 0) + 1,
            type: activePartSubTab === 'purchase' ? 'จัดซื้อ' : 'เบิกคลัง',
            date: new Date().toISOString().split('T')[0],
            vendor: '',
            approveDate: '',
            deliveryDate: '',
            invoiceNo: '',
            dueDate: '',
            totalIncVat: 0,
            totalExcVat: 0,
            itemCount: 0,
            attach: ''
        });
        setEditingPart(null);
        setIsAddingPart(true);
    };

    const handleEditPart = (part: any) => {
        setPartFormData({
            ...part,
            date: part.date ? part.date.split('T')[0] : '',
            approveDate: part.approveDate ? part.approveDate.split('T')[0] : '',
            deliveryDate: part.deliveryDate ? part.deliveryDate.split('T')[0] : '',
            dueDate: part.dueDate ? part.dueDate.split('T')[0] : ''
        });
        setEditingPart(part);
        setIsAddingPart(true);
    };

    const handleSavePart = async () => {
        if (!jobId) return;
        setPartSaving(true);
        try {
            const res = await api.savePart(jobId, partFormData);
            if (res.status === 'success') {
                setIsAddingPart(false);
                setEditingPart(null);
                await loadData(true);
                if (onStatusChange) onStatusChange();
                if (showToast) showToast(editingPart ? 'แก้ไขข้อมูลอะไหล่สำเร็จ' : 'บันทึกข้อมูลอะไหล่สำเร็จ');
            } else {
                if (showToast) showToast(res.message || 'บันทึกไม่สำเร็จ', 'error');
                else alert(res.message || 'บันทึกไม่สำเร็จ');
            }
        } catch (e) {
            if (showToast) showToast('Network Error', 'error');
            else alert('Network Error');
        } finally {
            setPartSaving(false);
        }
    };

    const handleDeletePart = async (partId: string) => {
        if (!partId) return;
        
        setPartSaving(true);
        try {
            const res = await api.deletePart(partId);
            if (res.status === 'success') {
                await loadData(true);
                if (onStatusChange) onStatusChange();
                setDeletingPartId(null);
                if (showToast) showToast('ลบข้อมูลอะไหล่สำเร็จ');
            } else {
                if (showToast) showToast(res.message || 'ลบไม่สำเร็จ', 'error');
                else alert('ลบไม่สำเร็จ');
            }
        } catch (e) {
            if (showToast) showToast('Network Error', 'error');
            else alert('Network Error');
        } finally {
            setPartSaving(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingFile(true);
        try {
            const reader = new FileReader();
            reader.onload = async (event) => {
                const base64 = (event.target?.result as string).split(',')[1];
                const res = await api.uploadFile(base64, file.name, file.type);
                if (res.status === 'success' && res.data?.url) {
                    setPartFormData({ ...partFormData, attach: res.data.url });
                    if (showToast) showToast('อัปโหลดไฟล์สำเร็จ');
                } else {
                    if (showToast) showToast(res.message || 'อัปโหลดไม่สำเร็จ', 'error');
                }
                setUploadingFile(false);
            };
            reader.readAsDataURL(file);
        } catch (error) {
            console.error("Upload error:", error);
            if (showToast) showToast('เกิดข้อผิดพลาดในการอัปโหลด', 'error');
            setUploadingFile(false);
        }
    };

    const toggleWorker = (user: User) => {
        const exists = opFormData.workers.find((w: any) => w.id === user.id);
        if (exists) {
            setOpFormData({
                ...opFormData,
                workers: opFormData.workers.filter((w: any) => w.id !== user.id)
            });
        } else {
            setOpFormData({
                ...opFormData,
                workers: [...opFormData.workers, { id: user.id, name: user.name, imgPath: user.avatar || '' }]
            });
        }
    };
  
    const loadData = async (force = false) => {
      // If we already have operations and parts from initialJob (cache), we can skip fetching
      // unless force is true
      if (!force && initialJob?.operations && initialJob?.parts) {
        setDetailsLoading(false);
        setLoading(false);
        return;
      }

      setFetchError(false);
      if (!initialJob) setLoading(true);
      setDetailsLoading(true);
      
      try {
        const res = await api.getJobDetail(jobId);
        if (res.status === 'success' && res.data) {
          setData(res.data);
        } else {
          console.error("Fetch error:", res.message);
          setFetchError(true);
        }
      } catch (e) {
        console.error("Network error:", e);
        setFetchError(true);
      } finally {
        setLoading(false);
        setDetailsLoading(false);
      }
    };

    useEffect(() => {
      if (initialJob) {
        setData(initialJob);
        setDetailsLoading(!initialJob.operations);
        setLoading(false);
      }
      loadData();
    }, [jobId, initialJob]);

    const handleStatusUpdate = async (newStatus: string) => {
      if (!newStatus) return;
      if (!confirm(`ยืนยันการเปลี่ยนสถานะเป็น "${newStatus}" ?`)) return;

      setUpdating(true);
      try {
        const res = await api.updateJobStatus(jobId, newStatus);
        if (res.status === 'success') {
          await loadData();
          onStatusChange();
          if (showToast) showToast(`อัปเดตสถานะเป็น "${newStatus}" สำเร็จ`);
        } else {
          if (showToast) showToast(res.message || 'เกิดข้อผิดพลาดในการอัปเดตสถานะ', 'error');
          else alert(res.message || 'เกิดข้อผิดพลาดในการอัปเดตสถานะ');
        }
      } catch (e) {
        if (showToast) showToast('Network Error', 'error');
        else alert('Network Error');
      } finally {
        setUpdating(false);
      }
    };

    const canEdit = user && (user.role === 'Admin' || user.role === 'Approver' || user.role === 'Manager' || user.role === 'Dispatcher');

    if (!jobId) return null;

    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-md animate-fade-in">
         <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-scale-in">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10">
               <div>
                  <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                     <FileText className="text-indigo-600" size={24}/> 
                     รายละเอียดงาน {jobId}
                  </h3>
               </div>
               <div className="flex items-center gap-2">
                  {canEdit && !isEditing && (
                     <button onClick={handleEditClick} className="px-3 py-1.5 text-sm font-bold text-indigo-600 hover:bg-indigo-50 rounded-lg transition border border-indigo-200">
                        แก้ไขข้อมูล
                     </button>
                  )}
                  {isEditing && (
                     <>
                        <button onClick={() => setIsEditing(false)} className="px-3 py-1.5 text-sm font-bold text-slate-500 hover:bg-slate-100 rounded-lg transition border border-slate-200" disabled={saving}>
                           ยกเลิก
                        </button>
                        <button onClick={handleSaveEdit} className="px-3 py-1.5 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition flex items-center gap-2" disabled={saving}>
                           {saving ? <Loader2 size={16} className="animate-spin" /> : null}
                           บันทึก
                        </button>
                     </>
                  )}
                  <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-red-500 transition ml-2">
                     <X size={24} />
                  </button>
               </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
               {loading ? (
                  <div className="flex flex-col items-center justify-center py-20">
                     <Loader2 size={40} className="animate-spin text-indigo-600 mb-4"/>
                     <p className="text-slate-400">กำลังโหลดข้อมูล...</p>
                  </div>
               ) : data ? (
                  <>
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-2 space-y-4">
                           <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
                              <h4 className="text-xs font-bold text-indigo-500 uppercase mb-2">ชื่องาน / รายละเอียด</h4>
                              {isEditing ? (
                                 <div className="space-y-2">
                                    <textarea 
                                       value={editData.desc || ''} 
                                       onChange={e => setEditData({...editData, desc: e.target.value})}
                                       className="w-full p-2 text-sm border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white min-h-[80px]"
                                       placeholder="รายละเอียดงาน"
                                    />
                                    <div className="flex gap-2">
                                       <input 
                                          type="text" 
                                          value={editData.jobType || ''} 
                                          onChange={e => setEditData({...editData, jobType: e.target.value})}
                                          className="flex-1 p-2 text-sm border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                                          placeholder="ประเภทงาน"
                                       />
                                       <select 
                                          value={editData.dept || ''} 
                                          onChange={e => setEditData({...editData, dept: e.target.value})}
                                          className="w-24 p-2 text-sm border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                                       >
                                          <option value="">แผนก</option>
                                          {DEPARTMENTS.map(d => (
                                             <option key={d} value={d}>{d}</option>
                                          ))}
                                       </select>
                                    </div>
                                    <div className="flex flex-col gap-2 mt-2 pt-2 border-t border-indigo-100">
                                       <div className="flex gap-2">
                                          <select 
                                             value={editData.pendingType || ''} 
                                             onChange={e => setEditData({...editData, pendingType: e.target.value})}
                                             className="w-1/3 p-2 text-sm border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                                          >
                                             <option value="">-- ประเภทงานค้าง --</option>
                                             <option value="ตรวจสอบรายละเอียด">ตรวจสอบรายละเอียด</option>
                                             <option value="จัดหาอะไหล่ (เบิก, จัดซื้อ/จ้าง, ส่งมอบ)">จัดหาอะไหล่ (เบิก, จัดซื้อ/จ้าง, ส่งมอบ)</option>
                                             <option value="รอดำเนินการ">รอดำเนินการ</option>
                                             <option value="ดำเนินการ">ดำเนินการ</option>
                                             <option value="ปิดงาน (ค่าใช้จ่าย/ประวัติ/แจ้งงานเสร็จ)">ปิดงาน (ค่าใช้จ่าย/ประวัติ/แจ้งงานเสร็จ)</option>
                                          </select>
                                          <textarea 
                                             value={editData.pendingDesc || ''} 
                                             onChange={e => setEditData({...editData, pendingDesc: e.target.value})}
                                             className="flex-1 p-2 text-sm border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white min-h-[80px]"
                                             placeholder="รายละเอียดงานค้าง"
                                          />
                                       </div>
                                    </div>
                                 </div>
                              ) : (
                                 <>
                                    <p className="text-lg font-semibold text-slate-800">{data.desc}</p>
                                    <p className="text-sm text-slate-500 mt-1">ประเภท: {data.jobType} | แผนก: {data.dept}</p>
                                    {data.pendingType && data.pendingType !== '-' && (
                                       <div className="mt-2 pt-2 border-t border-indigo-100">
                                          <p className="text-xs font-bold text-amber-600">งานค้าง: {data.pendingType}</p>
                                          {data.pendingDesc && data.pendingDesc !== '-' && <p className="text-sm text-slate-600">{data.pendingDesc}</p>}
                                       </div>
                                    )}
                                 </>
                              )}
                           </div>
                           <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                                 <p className="text-[10px] uppercase text-slate-400 font-bold mb-1">วันที่รับแจ้ง</p>
                                 <div className="flex items-center gap-2 font-medium text-slate-700">
                                    <Calendar size={16} className="text-indigo-500"/> {formatDate(data.date)}
                                 </div>
                              </div>
                              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                                 <p className="text-[10px] uppercase text-slate-400 font-bold mb-1">ระยะเวลา</p>
                                 <div className="flex items-center gap-2 font-medium text-slate-700">
                                    <Clock size={16} className="text-orange-500"/> {data.duration || '0'} เดือน
                                 </div>
                              </div>
                              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 relative group">
                                 <p className="text-[10px] uppercase text-slate-400 font-bold mb-1">สถานะปัจจุบัน</p>
                                 <div className="flex items-center justify-between">
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold border ${STATUS_COLORS[data.status] || STATUS_COLORS['default']}`}>
                                      {data.status}
                                    </span>
                                    {canEdit && (
                                      <div className="relative">
                                         <select 
                                            value="" 
                                            onChange={(e) => handleStatusUpdate(e.target.value)}
                                            disabled={updating}
                                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                         >
                                            <option value="" disabled>เปลี่ยนสถานะ</option>
                                            <option value="ระหว่างดำเนินการ">ระหว่างดำเนินการ</option>
                                            <option value="ปิดงาน">ปิดงาน</option>
                                            <option value="ยกเลิกเลขงาน">ยกเลิกเลขงาน</option>
                                            <option value="ขออนุมัติปิดงาน">ขออนุมัติปิดงาน</option>
                                            <option value="ขออนุมัติยกเลิกเลขงาน">ขออนุมัติยกเลิกเลขงาน</option>
                                            <option value="ไม่อนุมัติ">ไม่อนุมัติ</option>
                                         </select>
                                         {updating ? (
                                           <Loader2 size={16} className="animate-spin text-slate-400"/>
                                         ) : (
                                           <div className="p-1 hover:bg-slate-200 rounded cursor-pointer text-slate-400 hover:text-indigo-600 transition" title="เปลี่ยนสถานะ">
                                              <Edit3 size={16} />
                                           </div>
                                         )}
                                      </div>
                                    )}
                                 </div>
                              </div>
                           </div>
                        </div>
                        
                        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                           <div>
                              <p className="text-[10px] uppercase text-slate-400 font-bold mb-2">ผู้ส่งงาน</p>
                              {isEditing ? (
                                 <input 
                                    type="text" 
                                    value={editData.sender || ''} 
                                    onChange={e => setEditData({...editData, sender: e.target.value})}
                                    className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                    placeholder="ผู้ส่งงาน"
                                 />
                              ) : (
                                 <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500"><Building size={16}/></div>
                                    <span className="text-sm font-medium">{data.sender}</span>
                                 </div>
                              )}
                           </div>
                           <div className="pt-3 border-t border-slate-100">
                              <p className="text-[10px] uppercase text-slate-400 font-bold mb-2">ผู้รับผิดชอบ</p>
                              {isEditing ? (
                                 <select 
                                    value={editData.responsible?.id || ''} 
                                    onChange={e => {
                                       const selectedUser = users.find(u => u.id === e.target.value);
                                       setEditData({
                                          ...editData, 
                                          responsible: selectedUser ? { id: selectedUser.id, name: selectedUser.name, avatar: selectedUser.avatar } : undefined
                                       });
                                    }}
                                    className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                                 >
                                    <option value="">-- เลือกผู้รับผิดชอบ --</option>
                                    {users.filter(u => u.dept === editData.dept).map(u => (
                                       <option key={u.id} value={u.id}>{u.id} - {u.name}</option>
                                    ))}
                                 </select>
                              ) : (
                                 <div className="flex items-center gap-2">
                                    {data.responsible?.avatar ? (
                                       <img src={data.responsible.avatar} className="w-8 h-8 rounded-full object-cover"/> 
                                    ) : (
                                       <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-500 flex items-center justify-center"><UserCircle size={18}/></div>
                                    )}
                                    <div>
                                       <p className="text-sm font-bold text-slate-700">{data.responsible?.name || '-'}</p>
                                       <p className="text-[10px] text-slate-400">ID: {data.responsible?.id}</p>
                                    </div>
                                 </div>
                              )}
                           </div>
                           <div className="pt-3 border-t border-slate-100">
                              <p className="text-[10px] uppercase text-slate-400 font-bold mb-2">ผู้อนุมัติ</p>
                              {isEditing ? (
                                 <select 
                                    value={editData.approver?.id || ''} 
                                    onChange={e => {
                                       const selectedUser = users.find(u => u.id === e.target.value);
                                       setEditData({
                                          ...editData, 
                                          approver: selectedUser ? { id: selectedUser.id, name: selectedUser.name, avatar: selectedUser.avatar } : undefined
                                       });
                                    }}
                                    className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                                 >
                                    <option value="">-- เลือกผู้อนุมัติ --</option>
                                    {users.filter(u => u.role === 'Approver' || u.role === 'Manager').map(u => (
                                       <option key={u.id} value={u.id}>{u.id} - {u.name} ({u.role})</option>
                                    ))}
                                 </select>
                              ) : (
                                 <div className="flex items-center gap-2">
                                    {data.approver?.avatar ? (
                                       <img src={data.approver.avatar} className="w-8 h-8 rounded-full object-cover"/> 
                                    ) : (
                                       <div className="w-8 h-8 rounded-full bg-purple-50 text-purple-500 flex items-center justify-center"><UserCircle size={18}/></div>
                                    )}
                                    <div>
                                       <p className="text-sm font-bold text-slate-700">{data.approver?.name || '-'}</p>
                                       <p className="text-[10px] text-slate-400">ID: {data.approver?.id}</p>
                                    </div>
                                 </div>
                              )}
                           </div>
                        </div>
                     </div>

                     {/* Tabs Navigation */}
                     <div className="flex border-b border-slate-200">
                        <button 
                           onClick={() => setActiveTab('parts')}
                           className={`px-6 py-3 text-sm font-bold transition-all border-b-2 flex items-center gap-2
                              ${activeTab === 'parts' ? 'border-indigo-600 text-indigo-600 bg-indigo-50/30' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}
                           `}
                        >
                           <Box size={16}/> การเบิกอะไหล่
                           {detailsLoading && activeTab === 'parts' && <Loader2 size={14} className="animate-spin" />}
                        </button>
                        <button 
                           onClick={() => setActiveTab('ops')}
                           className={`px-6 py-3 text-sm font-bold transition-all border-b-2 flex items-center gap-2
                              ${activeTab === 'ops' ? 'border-indigo-600 text-indigo-600 bg-indigo-50/30' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}
                           `}
                        >
                           <Activity size={16}/> การปฏิบัติงาน
                           {detailsLoading && activeTab === 'ops' && <Loader2 size={14} className="animate-spin" />}
                        </button>
                     </div>
  
                     <div className="animate-fade-in">
                        {activeTab === 'ops' ? (
                           <div className="space-y-4">
                              <div className="flex justify-between items-center mb-2">
                                 <h3 className="text-sm font-bold text-slate-700">บันทึกการปฏิบัติงาน</h3>
                                 {!isAddingOp && (
                                    <button 
                                       onClick={handleAddOp}
                                       className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 transition shadow-sm"
                                    >
                                       <Plus size={14}/> เพิ่มการปฏิบัติงาน
                                    </button>
                                 )}
                              </div>

                              {isAddingOp && (
                                 <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 mb-6 animate-slide-down">
                                    <div className="flex justify-between items-center mb-4">
                                       <h4 className="text-xs font-bold text-indigo-700 uppercase tracking-wider">
                                          {editingOp ? 'แก้ไขการปฏิบัติงาน' : 'เพิ่มการปฏิบัติงานใหม่'}
                                       </h4>
                                       <button onClick={() => setIsAddingOp(false)} className="text-slate-400 hover:text-slate-600"><X size={16}/></button>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                       <div>
                                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">วันที่ออกปฏิบัติงาน</label>
                                          <input 
                                             type="date" 
                                             value={opFormData.startDate}
                                             onChange={e => setOpFormData({...opFormData, startDate: e.target.value})}
                                             className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                          />
                                       </div>
                                       <div>
                                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">วันที่กลับจากปฏิบัติงาน</label>
                                          <input 
                                             type="date" 
                                             value={opFormData.endDate}
                                             onChange={e => setOpFormData({...opFormData, endDate: e.target.value})}
                                             className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                          />
                                       </div>
                                       <div>
                                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">สถานที่</label>
                                          <input 
                                             type="text" 
                                             value={opFormData.location}
                                             onChange={e => setOpFormData({...opFormData, location: e.target.value})}
                                             className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                             placeholder="ระบุสถานที่"
                                          />
                                       </div>
                                    </div>
                                    <div className="mb-4">
                                       <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">รายละเอียด/หมายเหตุ</label>
                                       <textarea 
                                          value={opFormData.remark}
                                          onChange={e => setOpFormData({...opFormData, remark: e.target.value})}
                                          className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none min-h-[80px]"
                                          placeholder="ระบุรายละเอียดการปฏิบัติงาน"
                                       />
                                    </div>
                                    <div className="mb-6">
                                       <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">
                                          ผู้ปฏิบัติงาน (เฉพาะแผนก {data?.dept || '...'})
                                       </label>
                                       <div className="flex flex-col gap-2">
                                          <div className="relative">
                                             <select 
                                                onChange={e => {
                                                   const user = users.find(u => u.id === e.target.value);
                                                   if (user) toggleWorker(user);
                                                   e.target.value = ""; 
                                                }}
                                                className="w-full p-2.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white appearance-none pr-10"
                                             >
                                                <option value="">-- เลือกผู้ปฏิบัติงานเพื่อเพิ่ม/ลบ --</option>
                                                {users
                                                  .filter(u => !data?.dept || u.dept === data.dept)
                                                  .map(u => (
                                                     <option key={u.id} value={u.id}>
                                                        {u.name} ({u.position})
                                                     </option>
                                                  ))
                                                }
                                             </select>
                                             <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                                                <Plus size={16} />
                                             </div>
                                          </div>
                                          
                                          <div className="flex flex-wrap gap-2 mt-1 p-3 border border-slate-100 rounded-lg bg-slate-50/50 min-h-[50px]">
                                             {opFormData.workers.map((w: any) => (
                                                <div key={w.id} className="flex items-center gap-1.5 px-2.5 py-1.5 bg-indigo-600 text-white rounded-lg text-[10px] font-bold shadow-sm animate-scale-in">
                                                   <div className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[8px]">
                                                      {w.name.charAt(0)}
                                                   </div>
                                                   {w.name}
                                                   <button 
                                                      onClick={() => toggleWorker({ id: w.id, name: w.name, avatar: w.imgPath } as any)} 
                                                      className="hover:bg-white/20 rounded p-0.5 transition ml-1"
                                                    >
                                                      <X size={12}/>
                                                   </button>
                                                </div>
                                             ))}
                                             {opFormData.workers.length === 0 && (
                                                <div className="flex items-center justify-center w-full py-2">
                                                   <span className="text-[10px] text-slate-400 italic">ยังไม่ได้เลือกผู้ปฏิบัติงาน</span>
                                                </div>
                                             )}
                                          </div>
                                       </div>
                                    </div>
                                    <div className="flex justify-end gap-2">
                                       <button 
                                          onClick={() => setIsAddingOp(false)}
                                          className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-lg transition"
                                       >
                                          ยกเลิก
                                       </button>
                                       <button 
                                          onClick={handleSaveOp}
                                          disabled={opSaving}
                                          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 transition disabled:opacity-50 shadow-md"
                                       >
                                          {opSaving ? <Loader2 size={14} className="animate-spin"/> : <Save size={14}/>}
                                          บันทึกข้อมูล
                                       </button>
                                    </div>
                                 </div>
                              )}

                              {fetchError ? (
                                 <div className="text-center py-10 bg-red-50 rounded-xl border border-red-100 flex flex-col items-center gap-2">
                                    <AlertTriangle size={24} className="text-red-400"/>
                                    <span className="text-sm text-red-600 font-medium">โหลดข้อมูลไม่สำเร็จ</span>
                                    <button onClick={loadData} className="text-xs text-indigo-600 hover:underline">ลองใหม่</button>
                                 </div>
                              ) : detailsLoading && !data.operations ? (
                                 <div className="text-center py-10 text-slate-400 text-sm animate-pulse">กำลังโหลดข้อมูลการปฏิบัติงาน...</div>
                              ) : data.operations && data.operations.length > 0 ? (
                                 <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                       <thead className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                          <tr>
                                             <th className="p-3 pl-4">ครั้งที่</th>
                                             <th className="p-3">ผู้ออกปฏิบัติงาน</th>
                                             <th className="p-3">วันที่ออกปฏิบัติงาน</th>
                                             <th className="p-3">วันที่กลับจากปฏิบัติงาน</th>
                                             <th className="p-3">สถานที่ปฏิบัติงาน</th>
                                             <th className="p-3">หมายเหตุ</th>
                                             <th className="p-3 text-right pr-4">จัดการ</th>
                                          </tr>
                                       </thead>
                                       <tbody className="divide-y divide-slate-100">
                                          {data.operations.map((op: any, i: number) => (
                                             <tr key={i} className="hover:bg-slate-50 transition group">
                                                <td className="p-3 pl-4 font-bold text-slate-400 font-num">{op.seq || i + 1}</td>
                                                <td className="p-3">
                                                   <div className="flex -space-x-2">
                                                      {op.workers.map((w: any, idx: number) => (
                                                         <div key={idx} className="w-6 h-6 rounded-full border border-white bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-500 overflow-hidden" title={w.name}>
                                                            {w.imgPath ? <img src={w.imgPath} className="w-full h-full object-cover"/> : w.name.charAt(0)}
                                                         </div>
                                                      ))}
                                                   </div>
                                                </td>
                                                <td className="p-3 text-slate-600 font-num">{formatDate(op.startDate)}</td>
                                                <td className="p-3 text-slate-600 font-num">{formatDate(op.endDate || op.startDate)}</td>
                                                <td className="p-3 text-slate-600">{op.location}</td>
                                                <td className="p-3 text-slate-500 max-w-[200px] truncate">{op.remark || op.detail}</td>
                                                <td className="p-3 text-right pr-4">
                                                   <div className="flex justify-end items-center gap-2">
                                                      {deletingOpId === op.id ? (
                                                         <div className="flex items-center gap-1 animate-in fade-in slide-in-from-right-2 duration-200">
                                                            <button 
                                                               onClick={() => handleDeleteOp(op.id)}
                                                               disabled={opSaving}
                                                               className="px-2 py-1 bg-red-500 text-white text-[10px] font-bold rounded hover:bg-red-600 transition shadow-sm disabled:opacity-50"
                                                            >
                                                               {opSaving ? '...' : 'ยืนยันลบ'}
                                                            </button>
                                                            <button 
                                                               onClick={() => setDeletingOpId(null)}
                                                               disabled={opSaving}
                                                               className="px-2 py-1 bg-slate-100 text-slate-500 text-[10px] font-bold rounded hover:bg-slate-200 transition"
                                                            >
                                                               ยกเลิก
                                                            </button>
                                                         </div>
                                                      ) : (
                                                         <>
                                                            <button 
                                                               onClick={(e) => {
                                                                  e.stopPropagation();
                                                                  handleEditOp(op);
                                                               }}
                                                               className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all active:scale-95"
                                                               title="แก้ไข"
                                                            >
                                                               <Edit3 size={16}/>
                                                            </button>
                                                            <button 
                                                               type="button"
                                                               onClick={(e) => {
                                                                  e.preventDefault();
                                                                  e.stopPropagation();
                                                                  setDeletingOpId(op.id);
                                                               }}
                                                               className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all active:scale-95 flex items-center justify-center"
                                                               title="ลบ"
                                                            >
                                                               <Trash2 size={18} />
                                                            </button>
                                                         </>
                                                      )}
                                                   </div>
                                                </td>
                                             </tr>
                                          ))}
                                       </tbody>
                                    </table>
                                 </div>
                              ) : (
                                 <div className="text-center py-12 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                                    ยังไม่มีข้อมูลการปฏิบัติงาน
                                 </div>
                              )}
                           </div>
                        ) : (
                           <div className="space-y-4">
                               <div className="flex justify-between items-center mb-2">
                                  <h3 className="text-sm font-bold text-slate-700">รายการเบิกอะไหล่</h3>
                                  {!isAddingPart && (
                                     <button 
                                        onClick={handleAddPart}
                                        className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 transition shadow-sm"
                                     >
                                        <Plus size={14}/> เพิ่มรายการอะไหล่
                                     </button>
                                  )}
                               </div>

                               {isAddingPart && (
                                  <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 mb-6 animate-slide-down">
                                     <div className="flex justify-between items-center mb-4">
                                        <h4 className="text-xs font-bold text-indigo-700 uppercase tracking-wider">
                                           {editingPart ? 'แก้ไขรายการอะไหล่' : 'เพิ่มรายการอะไหล่ใหม่'}
                                        </h4>
                                        <button onClick={() => setIsAddingPart(false)} className="text-slate-400 hover:text-slate-600"><X size={16}/></button>
                                     </div>
                                     <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                                        <div>
                                           <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">ลำดับ</label>
                                           <input 
                                              type="number" 
                                              value={partFormData.seq}
                                              onChange={e => setPartFormData({...partFormData, seq: e.target.value})}
                                              className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                           />
                                        </div>
                                        <div>
                                           <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">ชนิด</label>
                                           <select 
                                              value={partFormData.type}
                                              onChange={e => setPartFormData({...partFormData, type: e.target.value})}
                                              className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                                           >
                                              <option value="จัดซื้อ">จัดซื้อ</option>
                                              <option value="จัดจ้าง">จัดจ้าง</option>
                                              <option value="เบิกคลัง">เบิกคลัง</option>
                                           </select>
                                        </div>
                                        {partFormData.type === 'เบิกคลัง' && (
                                           <div>
                                              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">วันที่เบิกอะไหล่</label>
                                              <input 
                                                 type="date" 
                                                 value={partFormData.date}
                                                 onChange={e => setPartFormData({...partFormData, date: e.target.value})}
                                                 className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                              />
                                           </div>
                                        )}
                                        {(partFormData.type === 'จัดซื้อ' || partFormData.type === 'จัดจ้าง') && (
                                           <>
                                              <div>
                                                 <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">ผู้ขาย/รับจ้าง</label>
                                                 <input 
                                                    type="text" 
                                                    value={partFormData.vendor}
                                                    onChange={e => setPartFormData({...partFormData, vendor: e.target.value})}
                                                    className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                                    placeholder="ชื่อร้านค้า/บริษัท"
                                                 />
                                              </div>
                                              <div>
                                                 <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">วันที่อนุมัติจัดซื้อ/ว่าจ้าง</label>
                                                 <input 
                                                    type="date" 
                                                    value={partFormData.approveDate}
                                                    onChange={e => setPartFormData({...partFormData, approveDate: e.target.value})}
                                                    className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                                 />
                                              </div>
                                              <div>
                                                 <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">วันที่ร้านส่งของ</label>
                                                 <input 
                                                    type="date" 
                                                    value={partFormData.deliveryDate}
                                                    onChange={e => setPartFormData({...partFormData, deliveryDate: e.target.value})}
                                                    className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                                 />
                                              </div>
                                           </>
                                        )}
                                        <div>
                                           <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">เลขที่ใบสำคัญ</label>
                                           <input 
                                              type="text" 
                                              value={partFormData.invoiceNo}
                                              onChange={e => setPartFormData({...partFormData, invoiceNo: e.target.value})}
                                              className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                           />
                                        </div>
                                        <div>
                                           <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">กำหนดส่งมอบ</label>
                                           <input 
                                              type="date" 
                                              value={partFormData.dueDate}
                                              onChange={e => setPartFormData({...partFormData, dueDate: e.target.value})}
                                              className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                           />
                                        </div>
                                        {(partFormData.type === 'จัดซื้อ' || partFormData.type === 'จัดจ้าง') && (
                                           <div>
                                              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">จำนวนเงิน (รวมภาษี)</label>
                                              <input 
                                                 type="number" 
                                                 value={partFormData.totalIncVat}
                                                 onChange={e => setPartFormData({...partFormData, totalIncVat: parseFloat(e.target.value) || 0})}
                                                 className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                              />
                                           </div>
                                        )}
                                        {partFormData.type === 'เบิกคลัง' && (
                                           <div>
                                              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">จำนวนเงิน (ไม่รวมภาษี)</label>
                                              <input 
                                                 type="number" 
                                                 value={partFormData.totalExcVat}
                                                 onChange={e => setPartFormData({...partFormData, totalExcVat: parseFloat(e.target.value) || 0})}
                                                 className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                              />
                                           </div>
                                        )}
                                        <div>
                                           <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">จำนวนรายการ</label>
                                           <input 
                                              type="number" 
                                              value={partFormData.itemCount}
                                              onChange={e => setPartFormData({...partFormData, itemCount: parseInt(e.target.value) || 0})}
                                              className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                           />
                                        </div>
                                        <div>
                                           <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">เอกสารแนบ</label>
                                           <div className="flex items-center gap-2">
                                              <label className="flex-1 cursor-pointer">
                                                 <div className="flex items-center justify-center gap-2 p-2 text-sm border border-dashed border-slate-300 rounded-lg hover:bg-slate-50 transition text-slate-500">
                                                    {uploadingFile ? <Loader2 size={16} className="animate-spin"/> : <Plus size={16}/>}
                                                    {partFormData.attach ? 'เปลี่ยนไฟล์' : 'อัปโหลดไฟล์'}
                                                 </div>
                                                 <input 
                                                    type="file" 
                                                    className="hidden" 
                                                    onChange={handleFileUpload}
                                                    disabled={uploadingFile}
                                                 />
                                              </label>
                                              {partFormData.attach && (
                                                 <a 
                                                    href={partFormData.attach} 
                                                    target="_blank" 
                                                    rel="noreferrer"
                                                    className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                                                    title="ดูไฟล์"
                                                 >
                                                    <FileText size={18}/>
                                                 </a>
                                              )}
                                           </div>
                                        </div>
                                     </div>
                                     <div className="flex justify-end gap-3">
                                        <button 
                                           onClick={() => setIsAddingPart(false)}
                                           className="px-4 py-2 text-sm font-bold text-slate-500 hover:text-slate-700 transition"
                                        >
                                           ยกเลิก
                                        </button>
                                        <button 
                                           onClick={handleSavePart}
                                           disabled={partSaving}
                                           className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg hover:bg-indigo-700 transition shadow-md disabled:opacity-50"
                                        >
                                           {partSaving ? <Loader2 size={16} className="animate-spin"/> : <Save size={16}/>}
                                           {editingPart ? 'อัปเดตข้อมูล' : 'บันทึกข้อมูล'}
                                        </button>
                                     </div>
                                  </div>
                               )}

                               <div className="flex items-center gap-2 mb-4">
                                  <button
                                     onClick={() => setActivePartSubTab('purchase')}
                                     className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                                        activePartSubTab === 'purchase' 
                                           ? 'bg-indigo-600 text-white shadow-md' 
                                           : 'bg-white text-slate-500 hover:bg-slate-50 border border-slate-200'
                                     }`}
                                  >
                                     จัดซื้อ / จัดจ้าง
                                     {data.parts && (
                                        <span className={`ml-2 px-1.5 py-0.5 rounded-md text-[10px] ${
                                           activePartSubTab === 'purchase' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-400'
                                        }`}>
                                           {data.parts.filter((p: any) => p.type === 'จัดซื้อ' || p.type === 'จัดจ้าง').length}
                                        </span>
                                     )}
                                  </button>
                                  <button
                                     onClick={() => setActivePartSubTab('warehouse')}
                                     className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                                        activePartSubTab === 'warehouse' 
                                           ? 'bg-indigo-600 text-white shadow-md' 
                                           : 'bg-white text-slate-500 hover:bg-slate-50 border border-slate-200'
                                     }`}
                                  >
                                     เบิกคลัง
                                     {data.parts && (
                                        <span className={`ml-2 px-1.5 py-0.5 rounded-md text-[10px] ${
                                           activePartSubTab === 'warehouse' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-400'
                                        }`}>
                                           {data.parts.filter((p: any) => p.type === 'เบิกคลัง').length}
                                        </span>
                                     )}
                                  </button>
                               </div>

                               <div className="space-y-4">
                                  {fetchError ? (
                                     <div className="p-8 text-center text-red-500 text-xs bg-white rounded-xl border border-red-100">โหลดข้อมูลไม่สำเร็จ</div>
                                  ) : detailsLoading && !data.parts ? (
                                     <div className="p-8 text-center text-slate-400 text-xs animate-pulse bg-white rounded-xl border border-slate-100">กำลังโหลดข้อมูลอะไหล่...</div>
                                  ) : (
                                     <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm overflow-x-auto">
                                        <table className="w-full text-sm text-left">
                                           <thead className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                              <tr>
                                                 <th className="p-3 pl-4">ลำดับ</th>
                                                 {activePartSubTab === 'purchase' ? (
                                                    <>
                                                       <th className="p-3">วันที่อนุมัติ</th>
                                                       <th className="p-3">ผู้ขาย/รับจ้าง</th>
                                                       <th className="p-3 text-right">จำนวนเงิน (รวมภาษี)</th>
                                                       <th className="p-3">กำหนดส่งมอบ</th>
                                                    </>
                                                 ) : (
                                                    <>
                                                       <th className="p-3">วันที่เบิก</th>
                                                       <th className="p-3 text-center">จำนวนรายการ</th>
                                                       <th className="p-3 text-right">จำนวนเงิน (ไม่รวมภาษี)</th>
                                                    </>
                                                 )}
                                                 <th className="p-3 text-center">แนบ</th>
                                                 <th className="p-3 text-right pr-4">จัดการ</th>
                                              </tr>
                                           </thead>
                                           <tbody className="divide-y divide-slate-100">
                                              {data.parts && data.parts.filter((p: any) => 
                                                 activePartSubTab === 'purchase' 
                                                    ? (p.type === 'จัดซื้อ' || p.type === 'จัดจ้าง') 
                                                    : p.type === 'เบิกคลัง'
                                              ).length > 0 ? (
                                                 data.parts
                                                    .filter((p: any) => 
                                                       activePartSubTab === 'purchase' 
                                                          ? (p.type === 'จัดซื้อ' || p.type === 'จัดจ้าง') 
                                                          : p.type === 'เบิกคลัง'
                                                    )
                                                    .map((p: any, i: number) => (
                                                       <tr key={i} className="hover:bg-slate-50 transition group">
                                                          <td className="p-3 pl-4 font-num text-slate-500">{p.seq}</td>
                                                          {activePartSubTab === 'purchase' ? (
                                                             <>
                                                                <td className="p-3 font-num text-slate-600">{formatDate(p.approveDate)}</td>
                                                                <td className="p-3 text-slate-600 truncate max-w-[150px]" title={p.vendor}>{p.vendor}</td>
                                                                <td className="p-3 text-right font-bold text-slate-700 font-num">
                                                                   {Number(p.totalIncVat).toLocaleString()}
                                                                </td>
                                                                <td className="p-3 font-num text-slate-600">{formatDate(p.dueDate)}</td>
                                                             </>
                                                          ) : (
                                                             <>
                                                                <td className="p-3 font-num text-slate-600">{formatDate(p.date)}</td>
                                                                <td className="p-3 text-center font-num text-slate-600">{p.itemCount}</td>
                                                                <td className="p-3 text-right font-bold text-slate-700 font-num">
                                                                   {Number(p.totalExcVat).toLocaleString()}
                                                                </td>
                                                             </>
                                                          )}
                                                          <td className="p-3 text-center">
                                                             {p.attach ? (
                                                                <a href={p.attach} target="_blank" rel="noreferrer" className="text-indigo-600 hover:text-indigo-800 transition">
                                                                   <FileText size={14} className="mx-auto"/>
                                                                </a>
                                                             ) : '-'}
                                                          </td>
                                                          <td className="p-3 text-right pr-4">
                                                             <div className="flex items-center justify-end gap-1">
                                                                {deletingPartId === p.id ? (
                                                                   <div className="flex items-center gap-1 animate-in fade-in slide-in-from-right-2 duration-200">
                                                                      <button 
                                                                         onClick={() => handleDeletePart(p.id)}
                                                                         disabled={partSaving}
                                                                         className="px-2 py-1 bg-red-500 text-white text-[10px] font-bold rounded hover:bg-red-600 transition shadow-sm disabled:opacity-50"
                                                                      >
                                                                         {partSaving ? '...' : 'ยืนยันลบ'}
                                                                      </button>
                                                                      <button 
                                                                         onClick={() => setDeletingPartId(null)}
                                                                         disabled={partSaving}
                                                                         className="px-2 py-1 bg-slate-100 text-slate-500 text-[10px] font-bold rounded hover:bg-slate-200 transition"
                                                                      >
                                                                         ยกเลิก
                                                                      </button>
                                                                   </div>
                                                                ) : (
                                                                   <>
                                                                      <button 
                                                                         onClick={() => handleEditPart(p)}
                                                                         className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition"
                                                                      >
                                                                         <Edit3 size={14}/>
                                                                      </button>
                                                                      <button 
                                                                         onClick={(e) => {
                                                                            e.preventDefault();
                                                                            e.stopPropagation();
                                                                            if (!p.id) {
                                                                               alert('ไม่พบรหัสข้อมูลอะไหล่ (Part ID) - อาจเกิดจากคอลัมน์ ID ใน Google Sheet ไม่มีข้อมูล');
                                                                               return;
                                                                            }
                                                                            setDeletingPartId(p.id);
                                                                         }}
                                                                         className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition"
                                                                      >
                                                                         <Trash2 size={14}/>
                                                                      </button>
                                                                   </>
                                                                )}
                                                             </div>
                                                          </td>
                                                       </tr>
                                                    ))
                                              ) : (
                                                 <tr>
                                                    <td colSpan={activePartSubTab === 'purchase' ? 7 : 6} className="p-10 text-center text-slate-400">
                                                       ไม่มีรายการ{activePartSubTab === 'purchase' ? 'จัดซื้อ / จัดจ้าง' : 'เบิกคลัง'}
                                                    </td>
                                                 </tr>
                                              )}
                                           </tbody>
                                           {data.parts && data.parts.filter((p: any) => 
                                              activePartSubTab === 'purchase' 
                                                 ? (p.type === 'จัดซื้อ' || p.type === 'จัดจ้าง') 
                                                 : p.type === 'เบิกคลัง'
                                           ).length > 0 && (
                                              <tfoot className="bg-slate-50 font-bold text-slate-700">
                                                 <tr>
                                                    <td colSpan={activePartSubTab === 'purchase' ? 3 : 2} className="p-3 text-right">รวมเป็นเงินทั้งสิ้น</td>
                                                    <td className="p-3 text-right text-indigo-600 font-num">
                                                       {data.parts
                                                          .filter((p: any) => 
                                                             activePartSubTab === 'purchase' 
                                                                ? (p.type === 'จัดซื้อ' || p.type === 'จัดจ้าง') 
                                                                : p.type === 'เบิกคลัง'
                                                          )
                                                          .reduce((acc: number, p: any) => acc + (activePartSubTab === 'purchase' ? Number(p.totalIncVat) : Number(p.totalExcVat)), 0).toLocaleString()} บาท
                                                    </td>
                                                    <td colSpan={activePartSubTab === 'purchase' ? 3 : 2}></td>
                                                 </tr>
                                              </tfoot>
                                           )}
                                        </table>
                                     </div>
                                  )}
                               </div>
                            </div>
                        )}
                     </div>
                  </>
               ) : (
                  <div className="text-center text-red-500 py-20">ไม่พบข้อมูลงาน</div>
               )}
            </div>
         </div>
      </div>
    );
};
