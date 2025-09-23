import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Dashboard from "@/components/Dashboard";
import { signInAdmin, signUpAdmin, signOut, getCurrentAdminSession, checkAdminExists } from "@/lib/auth";
import { supabase } from "@/lib/supabaseClient";

const Admin = () => {
  const [isAuthed, setIsAuthed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [adminExists, setAdminExists] = useState(false);
  const [currentTab, setCurrentTab] = useState("login");

  // Check authentication status on component mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        // Quick connection test
        const { data: testData, error: testError } = await supabase.from('profiles').select('count').limit(1);
        
        if (testError) {
          console.error('Connection test failed:', testError);
          setError("Unable to connect to database. Please check your setup.");
          setLoading(false);
          return;
        }

        await checkAuthStatus();
      } catch (err) {
        console.error('Init auth failed:', err);
        setError("Authentication system error. Please try again.");
        setLoading(false);
      }
    };

    initAuth();
    
    // Fallback timeout to prevent infinite loading
    const timeout = setTimeout(() => {
      if (loading) {
        console.warn('⏰ Auth check timeout, forcing loading to false');
        setLoading(false);
        if (!adminExists) {
          setAdminExists(true);
          setCurrentTab("login");
        }
      }
    }, 5000);

    return () => clearTimeout(timeout);
  }, []);

  const checkAuthStatus = async () => {
    try {
      const { session, profile } = await Promise.race([
        getCurrentAdminSession(),
        new Promise<{ session: null; profile: null; error: string }>((_, reject) => 
          setTimeout(() => reject(new Error('Session check timeout')), 8000)
        )
      ]);
      
      if (session && profile) {
        setIsAuthed(true);
        setLoading(false);
        return;
      }

      const { exists } = await Promise.race([
        checkAdminExists(),
        new Promise<{ exists: boolean; error: string }>((_, reject) => 
          setTimeout(() => reject(new Error('Admin check timeout')), 8000)
        )
      ]);
      
      setAdminExists(exists);
      
      if (!exists) {
        setCurrentTab("signup");
      } else {
        setCurrentTab("login");
      }
    } catch (err) {
      // On error, assume not authenticated and show login
      setIsAuthed(false);
      setAdminExists(true);
      setCurrentTab("login");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setError("");
    setSuccess("");

    try {
      const { user, profile, error } = await signInAdmin(email, password);
      
      if (error) {
        setError(error);
      } else if (user && profile) {
        setSuccess("Login successful!");
        setIsAuthed(true);
        setEmail("");
        setPassword("");
      } else {
        setError("Login failed: Invalid credentials or insufficient permissions");
      }
    } catch (err) {
      setError(`Login failed: ${err.message || 'Please try again.'}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      setActionLoading(false);
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      setActionLoading(false);
      return;
    }

    try {
      const { user, error } = await signUpAdmin(email, password);
      
      if (error) {
        setError(error);
      } else if (user) {
        setSuccess("Admin account created successfully! Please check your email to verify your account, then login.");
        setAdminExists(true);
        setCurrentTab("login");
        setEmail("");
        setPassword("");
        setConfirmPassword("");
      }
    } catch (err) {
      setError("Signup failed. Please try again.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleLogout = async () => {
    setActionLoading(true);
    try {
      await signOut();
      setIsAuthed(false);
      setEmail("");
      setPassword("");
    } catch (err) {
      console.error('Logout failed:', err);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading...</p>
          <div className="mt-4 text-sm text-gray-500">
            <p>Checking authentication status...</p>
            <p>Supabase URL: {import.meta.env.VITE_SUPABASE_URL ? '✅ Configured' : '❌ Missing'}</p>
            <p>Anon Key: {import.meta.env.VITE_SUPABASE_ANON_KEY ? '✅ Configured' : '❌ Missing'}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md p-8 glass-strong border border-glass-border">
          <h1 className="text-2xl font-bold mb-6 text-center">
            {!adminExists ? "Create Admin Account" : "Admin Portal"}
          </h1>
          
          {adminExists && (
            <Tabs value={currentTab} onValueChange={setCurrentTab} className="mb-4">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Login</TabsTrigger>
                <TabsTrigger value="signup">Create Admin</TabsTrigger>
              </TabsList>
            </Tabs>
          )}

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert className="mb-4 border-green-200 text-green-800 bg-green-50">
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          {(!adminExists || currentTab === "signup") && (
            <form onSubmit={handleSignup} className="space-y-4">
              <Input 
                type="email" 
                placeholder="Admin Email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={actionLoading}
              />
              <Input 
                type="password" 
                placeholder="Password (min 6 characters)" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                disabled={actionLoading}
              />
              <Input 
                type="password" 
                placeholder="Confirm Password" 
                value={confirmPassword} 
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={actionLoading}
              />
              <Button 
                type="submit" 
                className="w-full" 
                variant="default"
                disabled={actionLoading}
              >
                {actionLoading ? "Creating..." : "Create Admin Account"}
              </Button>
            </form>
          )}

          {adminExists && currentTab === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <Input 
                type="email" 
                placeholder="Email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={actionLoading}
              />
              <Input 
                type="password" 
                placeholder="Password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={actionLoading}
              />
              <Button 
                type="submit" 
                className="w-full" 
                variant="default"
                disabled={actionLoading}
              >
                {actionLoading ? "Logging in..." : "Login"}
              </Button>
            </form>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <main>
        <Dashboard />
      </main>
    </div>
  );
};

export default Admin;