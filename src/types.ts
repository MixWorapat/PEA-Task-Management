
export interface User {
  id: string;
  name: string;
  role: 'User' | 'Manager' | 'Admin' | 'Approver' | 'Dispatcher' | 'Staff';
  dept: string;
  position: string;
  avatar?: string;
  password?: string;
}

export interface Job {
  id: string;
  desc: string;
  jobType: string;
  pendingType: string;
  pendingDesc: string;
  date: string; // Received Date
  duration: string;
  sender: string;
  responsible: {
    id: string;
    name: string;
    avatar?: string;
  };
  approver: {
    id: string;
    name: string;
    avatar?: string;
  };
  status: string;
  closeDate: string;
  dept: string;
}

export interface JobDetail extends Job {
  operations?: Operation[];
  parts?: Part[];
}

export interface Operation {
  id: string;
  jobId?: string;
  seq: string;
  startDate: string;
  endDate: string;
  workers: Array<{ id: string; name: string; imgPath: string }>;
  location: string;
  remark: string;
}

export interface Part {
  id: string;
  jobId?: string;
  seq: string;
  type: string;
  date: string;
  vendor: string;
  approveDate: string;
  deliveryDate: string;
  invoiceNo: string;
  dueDate: string;
  totalIncVat: number;
  totalExcVat: number;
  itemCount: number;
  attach: string;
}

export interface ApiResponse<T = any> {
  status: 'success' | 'error';
  data?: T;
  message?: string;
  user?: User; // specific for login
}

export interface DashboardStats {
  deptData: Record<string, { received: number; closed: number; pending: number }>;
  aging: { lt3: number; b36: number; b612: number; gt1: number };
}
