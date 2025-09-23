import { supabase } from './supabaseClient';

export interface AdminUser {
  id: string;
  email: string;
  role: 'admin';
  created_at: string;
}

// Admin signup - only allows specific admin roles
export async function signUpAdmin(email: string, password: string) {
  try {
    // First check if user already exists
    const { data: existingUser } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', email)
      .eq('role', 'admin')
      .single();

    if (existingUser) {
      throw new Error('Admin user already exists');
    }

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          role: 'admin'
        }
      }
    });

    if (authError) throw authError;

    // The trigger function should handle profile creation, but let's ensure it exists
    if (authData.user) {
      // Wait a moment for the trigger to execute
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Check if profile was created by trigger
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      // If trigger didn't work, create manually
      if (!existingProfile) {
        const { error: profileError } = await supabase
          .from('profiles')
          .insert([
            {
              id: authData.user.id,
              email: authData.user.email,
              role: 'admin',
              created_at: new Date().toISOString()
            }
          ]);

        if (profileError) {
          console.error('Profile creation error:', profileError);
          throw new Error(`Profile creation failed: ${profileError.message}`);
        }
      }
    }

    return { user: authData.user, error: null };
  } catch (error) {
    console.error('Signup error:', error);
    return { user: null, error: error.message || 'Signup failed' };
  }
}

// Admin signin
export async function signInAdmin(email: string, password: string) {
  try {
    console.log('Starting admin signin for:', email);
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      console.error('Auth signin error:', error);
      throw error;
    }

    if (!data.user) {
      throw new Error('No user returned from authentication');
    }

    console.log('Auth successful, checking admin role for user:', data.user.id);

    // Verify user has admin role
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .eq('role', 'admin')
      .single();

    if (profileError) {
      console.error('Profile fetch error:', profileError);
      await supabase.auth.signOut();
      throw new Error(`Profile verification failed: ${profileError.message}`);
    }

    if (!profile) {
      console.error('No admin profile found for user');
      await supabase.auth.signOut();
      throw new Error('Unauthorized: Admin access required');
    }

    console.log('Admin login successful:', { userId: data.user.id, role: profile.role });
    return { user: data.user, profile, error: null };
  } catch (error) {
    console.error('signInAdmin error:', error);
    return { user: null, profile: null, error: error.message || 'Login failed' };
  }
}

// Get current admin session
export async function getCurrentAdminSession() {
  try {
    // Add timeout to prevent hanging
    const { data: { session }, error } = await Promise.race([
      supabase.auth.getSession(),
      new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Session fetch timeout')), 10000)
      )
    ]);
    
    if (error) {
      return { session: null, profile: null, error: error.message };
    }
    
    if (!session) {
      return { session: null, profile: null, error: 'No active session' };
    }

    // Verify admin role with timeout
    const { data: profile, error: profileError } = await Promise.race([
      supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .eq('role', 'admin')
        .single(),
      new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Profile fetch timeout')), 10000)
      )
    ]);

    if (profileError) {
      return { session: null, profile: null, error: 'Admin access required' };
    }
    
    if (!profile) {
      return { session: null, profile: null, error: 'Admin access required' };
    }

    return { session, profile, error: null };
  } catch (error) {
    return { session: null, profile: null, error: error.message || 'Session check failed' };
  }
}

// Sign out
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  return { error };
}

// Check if admin exists (for initial setup)
export async function checkAdminExists() {
  try {
    console.log('🔎 Checking if admin exists...');
    
    const { data, error } = await Promise.race([
      supabase
        .from('profiles')
        .select('id')
        .eq('role', 'admin')
        .limit(1),
      new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Admin check timeout')), 5000)
      )
    ]);

    if (error) {
      console.error('❌ Admin check error:', error);
      throw error;
    }
    
    const exists = data && data.length > 0;
    console.log('📊 Admin exists result:', { exists, count: data?.length });
    
    return { exists, error: null };
  } catch (error) {
    console.error('💥 checkAdminExists exception:', error);
    return { exists: false, error: error.message };
  }
}