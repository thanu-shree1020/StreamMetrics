import React, { useState, useEffect } from 'react';
import { Star, MessageSquare, Check, EyeOff, Trash2, ShieldCheck, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';

export default function ReviewModeration() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/reviews');
      if (res.data.success) {
        setReviews(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleToggleApproval = async (review) => {
    try {
      const newStatus = review.is_approved ? 0 : 1;
      await api.put(`/admin/reviews/${review.id}/status`, { is_approved: newStatus });
      fetchReviews();
    } catch (err) {
      alert('Failed to update review status.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this review permanently?')) return;
    try {
      await api.delete(`/admin/reviews/${id}`);
      setReviews(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      alert('Failed to delete review.');
    }
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* Header */}
      <div className="border-b border-surface-border pb-6">
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Review Moderation Queue
        </h1>
        <p className="text-xs sm:text-sm text-gray-400 mt-1">
          Review community feedback, moderate inappropriate submissions, and maintain content standards.
        </p>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center">
          <div className="w-10 h-10 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
        </div>
      ) : reviews.length === 0 ? (
        <div className="py-20 text-center space-y-2 bg-surface rounded-2xl border border-surface-border">
          <MessageSquare className="w-12 h-12 text-gray-600 mx-auto" />
          <h3 className="text-sm font-bold text-gray-300">No community reviews logged</h3>
          <p className="text-xs text-gray-500">Reviews submitted by viewers will appear here for audit.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div key={rev.id} className="p-5 bg-surface rounded-2xl border border-surface-border flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-purple-400 truncate max-w-xs">
                    {rev.video_title}
                  </span>
                  <span className="text-gray-500">•</span>
                  <span className="text-xs text-white font-semibold">{rev.user_name}</span>
                  <div className="flex items-center space-x-0.5 text-amber-400">
                    {[...Array(rev.rating || 5)].map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-amber-400" />
                    ))}
                  </div>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                    rev.is_approved 
                      ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/40' 
                      : 'bg-amber-950/60 text-amber-400 border border-amber-800/40'
                  }`}>
                    {rev.is_approved ? 'Approved' : 'Hidden'}
                  </span>
                </div>

                <p className="text-xs text-gray-300 leading-relaxed">
                  "{rev.review_text}"
                </p>

                <div className="text-[10px] text-gray-500">
                  Posted on {new Date(rev.created_at).toLocaleString()}
                </div>
              </div>

              <div className="flex items-center space-x-2 flex-shrink-0">
                <button
                  onClick={() => handleToggleApproval(rev)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors flex items-center space-x-1.5 ${
                    rev.is_approved 
                      ? 'bg-zinc-800 text-gray-300 border-zinc-700 hover:bg-zinc-700' 
                      : 'bg-emerald-950/40 text-emerald-300 border-emerald-800/40 hover:bg-emerald-900/40'
                  }`}
                >
                  {rev.is_approved ? <EyeOff className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>{rev.is_approved ? 'Hide Review' : 'Approve'}</span>
                </button>

                <button
                  onClick={() => handleDelete(rev.id)}
                  className="p-2 rounded-xl bg-rose-950/40 text-rose-400 hover:bg-rose-900/40 border border-rose-800/40 transition-colors"
                  title="Delete Review"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  );
}
