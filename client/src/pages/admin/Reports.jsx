import React, { useState, useEffect } from 'react';
import { FileSpreadsheet, Download, Filter, RefreshCw, Table } from 'lucide-react';
import api from '../../services/api';

export default function Reports() {
  const [reportType, setReportType] = useState('viewership');
  const [filter, setFilter] = useState('30d');
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/admin/reports?type=${reportType}&filter=${filter}&format=json`);
      if (res.data.success) {
        setReportData(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [reportType, filter]);

  const handleExportCSV = () => {
    const token = localStorage.getItem('streammetrics_token');
    const url = `/api/admin/reports?type=${reportType}&filter=${filter}&format=csv`;
    
    // Trigger direct download via fetch with auth header
    fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.blob())
      .then(blob => {
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `StreamMetrics_${reportType}_report_${Date.now()}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      })
      .catch(err => alert('Failed to download CSV export.'));
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Compliance & Performance Reports
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Generate and export structured CSV audits for viewership, bandwidth delivery, and streaming reliability.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          disabled={reportData.length === 0}
          className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-900/30 transition-all hover:scale-105 disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV Report</span>
        </button>
      </div>

      {/* Report Controls */}
      <div className="p-4 bg-surface rounded-2xl border border-surface-border flex flex-col sm:flex-row items-center justify-between gap-4">
        
        {/* Report Type Selector */}
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <label className="text-xs font-bold uppercase text-gray-400 mr-1">Report Target:</label>
          {['viewership', 'bandwidth', 'performance'].map((t) => (
            <button
              key={t}
              onClick={() => setReportType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                reportType === t ? 'bg-purple-600 text-white shadow' : 'bg-surface-elevated text-gray-400 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Date Filter */}
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <label className="text-xs font-bold uppercase text-gray-400 mr-1">Window:</label>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-surface-elevated text-xs text-gray-200 py-1.5 px-3 rounded-lg border border-surface-border focus:outline-none focus:border-purple-500"
          >
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
        </div>

      </div>

      {/* Report Data Preview Table */}
      <div className="bg-surface rounded-2xl border border-surface-border overflow-hidden">
        <div className="p-4 border-b border-surface-border flex items-center justify-between text-xs text-gray-400">
          <span className="font-bold text-white uppercase tracking-wider">
            {reportType.toUpperCase()} DATA PREVIEW ({reportData.length} Records)
          </span>
          <span className="text-gray-500">Live MySQL Aggregation</span>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center">
            <div className="w-10 h-10 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
          </div>
        ) : reportData.length === 0 ? (
          <div className="py-20 text-center text-xs text-gray-500">
            No records found for the selected reporting parameters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-border bg-surface-elevated/40 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                  {Object.keys(reportData[0]).map((colKey) => (
                    <th key={colKey} className="py-3 px-4 capitalize">
                      {colKey.replace(/_/g, ' ')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border/60 text-xs font-mono">
                {reportData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-surface-elevated/40 transition-colors">
                    {Object.values(row).map((val, cellIdx) => (
                      <td key={cellIdx} className="py-2.5 px-4 text-gray-300">
                        {String(val)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
