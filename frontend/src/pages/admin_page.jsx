import React, { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';
import { 
  Users, FileText, Database, ShieldAlert, 
  Trash2, ShieldCheck, RefreshCw, BarChart, Activity
} from 'lucide-react';
import { ResponsiveContainer, BarChart as ReBarChart, Bar, XAxis, YAxis, Tooltip, Cell, PieChart, Pie } from 'recharts';

export default function AdminPage() {
  const [users, setUsers] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Tab control: 'users' | 'documents' | 'analytics'
  const [activeTab, setActiveTab] = useState('users');

  const fetchAdminData = async () => {
    setLoading(true);
    setError('');
    try {
      const [usersRes, docsRes, statsRes] = await Promise.all([
        adminAPI.listUsers(),
        adminAPI.listAllDocuments(),
        adminAPI.getStats()
      ]);
      setUsers(usersRes.data);
      setDocuments(docsRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Failed to load admin data', err);
      setError('Failed to retrieve system administrator reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleRoleToggle = async (userId, currentRole) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    if (!window.confirm(`Are you sure you want to change this user's role to ${newRole}?`)) {
      return;
    }
    try {
      await adminAPI.updateRole(userId, newRole);
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.detail || 'Failed to update user role.');
    }
  };

  const handleDeleteUser = async (userId, username) => {
    if (!window.confirm(`CRITICAL WARNING: Are you sure you want to permanently delete user "${username}"? This will delete their account and ALL uploaded documents and RAG indices.`)) {
      return;
    }
    try {
      await adminAPI.deleteUser(userId);
      setUsers(users.filter(u => u.id !== userId));
      const [docsRes, statsRes] = await Promise.all([
        adminAPI.listAllDocuments(),
        adminAPI.getStats()
      ]);
      setDocuments(docsRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.detail || 'Failed to delete user account.');
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4 py-40">
        <Loader2 size={36} className="animate-spin text-brand-600" />
        <span className="text-sm text-slate-500 font-semibold">Loading system management metrics...</span>
      </div>
    );
  }

  // Formatting chart data
  const docTypeData = stats ? Object.keys(stats.type_counts).map(key => ({
    name: key.toUpperCase(),
    value: stats.type_counts[key]
  })) : [];

  const riskData = stats ? Object.keys(stats.risk_counts).map(key => ({
    name: key.toUpperCase(),
    count: stats.risk_counts[key]
  })) : [];

  const COLORS = ['#6366F1', '#06B6D4', '#8B5CF6']; // Indigo, Cyan, Violet
  const RISK_COLORS = {
    'LOW': '#10B981',
    'MEDIUM': '#F59E0B',
    'HIGH': '#EF4444'
  };

  return (
    <div className="flex-1 p-8 overflow-y-auto bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-500 relative">
      
      {/* Decorative ambient spots */}
      <div className="ambient-glow top-[10%] right-[10%] w-[350px] h-[350px] bg-brand-500" />
      <div className="ambient-glow bottom-[10%] left-[5%] w-[400px] h-[400px] bg-royal-500" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-10 relative z-10">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Admin Console</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">Oversight of users, storage capacity, and analytics.</p>
        </div>
        <button
          onClick={fetchAdminData}
          className="btn-secondary inline-flex items-center gap-2 text-xs py-2.5 px-4 font-bold uppercase tracking-wider"
        >
          <RefreshCw size={14} /> Refresh Data
        </button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-10 relative z-10">
          <div className="glass-premium p-5 rounded-2xl flex items-center gap-4 card-hover-glow">
            <div className="p-3 bg-brand-500/10 text-brand-600 rounded-xl">
              <Users size={18} />
            </div>
            <div>
              <span className="block text-[10px] font-bold tracking-wider text-slate-500 uppercase">System Users</span>
              <span className="text-2xl font-extrabold">{stats.total_users}</span>
            </div>
          </div>

          <div className="glass-premium p-5 rounded-2xl flex items-center gap-4 card-hover-glow">
            <div className="p-3 bg-accent-500/10 text-accent-600 rounded-xl">
              <FileText size={18} />
            </div>
            <div>
              <span className="block text-[10px] font-bold tracking-wider text-slate-500 uppercase">Total Contracts</span>
              <span className="text-2xl font-extrabold">{stats.total_documents}</span>
            </div>
          </div>

          <div className="glass-premium p-5 rounded-2xl flex items-center gap-4 card-hover-glow">
            <div className="p-3 bg-green-500/10 text-green-600 rounded-xl">
              <Database size={18} />
            </div>
            <div>
              <span className="block text-[10px] font-bold tracking-wider text-slate-500 uppercase">Disk Space Used</span>
              <span className="text-2xl font-extrabold">{(stats.total_size_bytes / (1024 * 1024)).toFixed(2)} MB</span>
            </div>
          </div>

          <div className="glass-premium p-5 rounded-2xl flex items-center gap-4 card-hover-glow">
            <div className="p-3 bg-red-500/10 text-red-600 rounded-xl">
              <ShieldAlert size={18} />
            </div>
            <div>
              <span className="block text-[10px] font-bold tracking-wider text-slate-500 uppercase">High Risk Files</span>
              <span className="text-2xl font-bold text-red-600 dark:text-red-500">{stats.risk_counts.high || 0}</span>
            </div>
          </div>
        </div>
      )}

      {/* Admin Tab selection */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 mb-6 gap-6 relative z-10 bg-transparent">
        <button
          onClick={() => setActiveTab('users')}
          className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all duration-200 ${
            activeTab === 'users'
              ? 'border-brand-500 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-350'
          }`}
        >
          User Registry
        </button>
        <button
          onClick={() => setActiveTab('documents')}
          className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all duration-200 ${
            activeTab === 'documents'
              ? 'border-brand-500 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-350'
          }`}
        >
          Document Audit
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all duration-200 ${
            activeTab === 'analytics'
              ? 'border-brand-500 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-350'
          }`}
        >
          System Analytics
        </button>
      </div>

      {/* Tab Panels */}
      <div className="glass-premium p-6 rounded-3xl relative z-10">
        {activeTab === 'users' && (
          <div>
            <h2 className="text-base font-bold mb-6">User Accounts</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200/40 dark:border-slate-800/40 text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">
                    <th className="py-3 px-3">Username</th>
                    <th className="py-3 px-3">Email</th>
                    <th className="py-3 px-3">Role</th>
                    <th className="py-3 px-3">Joined Date</th>
                    <th className="py-3 px-3 text-center">Docs Owned</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/20">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-slate-500/5 transition-colors">
                      <td className="py-4 px-3 font-semibold text-slate-900 dark:text-white">{u.username}</td>
                      <td className="py-4 px-3 text-slate-500">{u.email}</td>
                      <td className="py-4 px-3">
                        <span className={`inline-block font-bold text-[8px] px-2 py-0.5 border rounded uppercase tracking-wider ${
                          u.role === 'admin' 
                            ? 'bg-red-500/10 text-red-500 border-red-500/20' 
                            : 'bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/10'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-4 px-3 text-slate-500">{new Date(u.created_at).toLocaleDateString()}</td>
                      <td className="py-4 px-3 text-center text-slate-700 dark:text-slate-350 font-bold">{u.document_count}</td>
                      <td className="py-4 px-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => handleRoleToggle(u.id, u.role)}
                            className="btn-secondary text-[9px] uppercase tracking-wider py-1.5 px-3 inline-flex items-center gap-1 font-bold shadow-sm"
                            title="Toggle user/admin role"
                          >
                            <ShieldCheck size={11} />
                            Role
                          </button>
                          <button
                            onClick={() => handleDeleteUser(u.id, u.username)}
                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title="Delete User account"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'documents' && (
          <div>
            <h2 className="text-base font-bold mb-6">All Uploaded Contracts</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200/40 dark:border-slate-800/40 text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">
                    <th className="py-3 px-3">Document Name</th>
                    <th className="py-3 px-3">Owner</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Size</th>
                    <th className="py-3 px-3">Uploaded</th>
                    <th className="py-3 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/20">
                  {documents.map(doc => (
                    <tr key={doc.id} className="hover:bg-slate-500/5 transition-colors">
                      <td className="py-4 px-3 font-semibold max-w-[200px] truncate text-slate-900 dark:text-white" title={doc.filename}>{doc.filename}</td>
                      <td className="py-4 px-3 text-slate-500 font-medium">{doc.owner_name}</td>
                      <td className="py-4 px-3 uppercase text-[9px] text-slate-400 dark:text-slate-500 font-bold">{doc.file_type}</td>
                      <td className="py-4 px-3 text-slate-500">{(doc.size_bytes / 1024).toFixed(1)} KB</td>
                      <td className="py-4 px-3 text-slate-500">{new Date(doc.created_at).toLocaleDateString()}</td>
                      <td className="py-4 px-3">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border ${
                          doc.status === 'completed' ? 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20' :
                          doc.status === 'processing' || doc.status === 'uploaded' ? 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20' :
                          'bg-red-500/10 text-red-600 border-red-500/20'
                        }`}>
                          {doc.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div>
            <h2 className="text-base font-bold mb-6">Contract Analytics Distribution</h2>
            
            <div className="grid md:grid-cols-2 gap-8">
              {/* Pie Chart for File types */}
              <div className="flex flex-col items-center p-6 bg-slate-50/50 dark:bg-slate-900/40 border border-slate-200/20 dark:border-slate-800/40 rounded-2xl">
                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-6 flex items-center gap-1.5">
                  <Activity size={14} /> Document Formats
                </h3>
                {docTypeData.length > 0 ? (
                  <div className="w-full h-60 flex justify-center items-center select-none">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={docTypeData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          outerRadius={75}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {docTypeData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-10">No format analytics recorded.</p>
                )}
              </div>

              {/* Bar Chart for Risks */}
              <div className="flex flex-col items-center p-6 bg-slate-50/50 dark:bg-slate-900/40 border border-slate-200/20 dark:border-slate-800/40 rounded-2xl">
                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-6 flex items-center gap-1.5">
                  <BarChart size={14} /> Risk Profile Ratings
                </h3>
                {riskData.length > 0 ? (
                  <div className="w-full h-60 select-none">
                    <ResponsiveContainer width="100%" height="100%">
                      <ReBarChart data={riskData} margin={{ top: 20, right: 20, left: -20, bottom: 5 }}>
                        <XAxis dataKey="name" stroke="#888888" fontSize={9} tickLine={false} axisLine={false} />
                        <YAxis stroke="#888888" fontSize={9} tickLine={false} axisLine={false} />
                        <Tooltip cursor={{ fill: 'transparent' }} />
                        <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                          {riskData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={RISK_COLORS[entry.name] || '#64748B'} />
                          ))}
                        </Bar>
                      </ReBarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-10">No risk analytics generated yet.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
