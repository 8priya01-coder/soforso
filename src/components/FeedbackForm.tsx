import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/config/supabase";

export const FeedbackForm = () => {
  const [feedback, setFeedback] = useState("");
  const [userFeedback, setUserFeedback] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchUserFeedback();
  }, []);

  const fetchUserFeedback = async () => {
    try {
      setLoading(true);
      
      // Get current user ID from Supabase auth
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.error('Session error:', sessionError);
        toast.error("Authentication error");
        return;
      }
      
      if (!session?.user) return;
      
      // Fetch user's feedback (RLS policies ensure they only get their own)
      // Try with all columns first
      let { data, error } = await supabase
        .from('feedback')
        .select('*')
        .order('created_at', { ascending: false });
      
      // If that fails due to missing columns, try with just the ones we know exist
      if (error && error.message.includes('column')) {
        console.warn('Trying fallback select method...');
        ({ data, error } = await supabase
          .from('feedback')
          .select('id, user_id, content, feedback_text, created_at')
          .order('created_at', { ascending: false }));
      }
        
      if (error) {
        console.error('Database error:', error);
        toast.error(`Failed to load feedback: ${error.message}`);
        return;
      }
      
      // Normalize to use `content` whether the column is `content` or `feedback_text`
      setUserFeedback((data || []).map((d: any) => ({ ...d, content: d.content ?? d.feedback_text })));
    } catch (error: any) {
      console.error('Error fetching feedback:', error);
      toast.error(`Failed to load feedback: ${error.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!feedback.trim()) {
      toast.error("Please enter your feedback");
      return;
    }
    
    try {
      // Get current user ID from Supabase auth
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.error('Session error:', sessionError);
        toast.error("Authentication error. Please try logging in again.");
        return;
      }
      
      if (!session?.user) {
        toast.error("You must be logged in to submit feedback");
        return;
      }
      
      // Insert feedback with RLS policy enforcement
      // Try with `content` column first (expected schema)
      let { error } = await supabase
        .from('feedback')
        .insert({
          user_id: session.user.id,
          content: feedback.trim()
          // Note: created_at will be set by the database default
        });
      
      // If that fails due to column mismatch or NOT NULL on feedback_text, try with `feedback_text`
      if (error) {
        const msg = (error.message || '').toLowerCase();
        const mentionsFeedbackText = msg.includes('feedback_text');
        const isNotNullViolation = error.code === '23502';
        const columnMissingContent = msg.includes('column') && msg.includes('content');

        if (mentionsFeedbackText || isNotNullViolation || columnMissingContent) {
          console.warn('Trying insert with feedback_text column...');
          ({ error } = await supabase
            .from('feedback')
            .insert({
              user_id: session.user.id,
              feedback_text: feedback.trim()
            }));
        }
      }
        
      if (error) {
        console.error('Database error:', error);
        toast.error(`Failed to submit feedback: ${error.message}`);
        return;
      }
      
      toast.success("Feedback submitted successfully! Thank you for helping us improve.");
      setFeedback("");
      
      // Refresh the feedback list
      fetchUserFeedback();
    } catch (error: any) {
      console.error('Error submitting feedback:', error);
      toast.error(`Failed to submit feedback: ${error.message || 'Unknown error'}`);
    }
  };

  return (
    <Card className="shadow-soft">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="w-6 h-6 text-primary" />
          Share Your Feedback
        </CardTitle>
        <CardDescription>
          Help us improve the platform by sharing your thoughts and suggestions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="feedback">Your Feedback</Label>
            <Textarea
              id="feedback"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Tell us about your experience, suggestions for improvement, or any concerns..."
              className="min-h-[120px]"
            />
          </div>
          <Button type="submit" className="w-full">
            Submit Feedback
          </Button>
        </form>
        
        {/* User's Previous Feedback */}
        <div className="mt-6">
          <h3 className="font-semibold mb-3">Your Previous Feedback</h3>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading your feedback...</p>
          ) : userFeedback.length === 0 ? (
            <p className="text-sm text-muted-foreground">You haven't submitted any feedback yet.</p>
          ) : (
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {userFeedback.map((item) => (
                <div key={item.id} className="p-3 bg-muted rounded-lg">
                  <p className="text-sm">{item.content}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(item.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
