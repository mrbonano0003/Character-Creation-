import { useState, useEffect, createContext, useContext, ReactNode, FormEvent } from 'react';
import { supabase } from './lib/supabase';
import type { User, Session } from '@supabase/supabase-js';
import { useTraits, useWeaknesses, useGenres } from './hooks/useSupabaseData';
import { Users, BookOpen, Sparkles, FileText, Key } from 'lucide-react';
import { GroupBuilder } from './components/GroupBuilder';
import { AIBackstory } from './components/AIBackstory';
import { AdminPanel } from './components/AdminPanel';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      (() => {
        setSession(session);
        setUser(session?.user ?? null);
      })();
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUp = async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    });
    if (!error) {
      await supabase.from('profiles').insert({ email });
    }
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

function Login({ onToggle }: { onToggle: () => void }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error: signInError } = await signIn(email, password);
    if (signInError) {
      setError(signInError.message);
    }
    setLoading(false);
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="bg-white rounded-2xl shadow-xl p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome Back</h1>
          <p className="text-gray-600">Sign in to BrightforgeHub</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter your password"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:bg-blue-400 transition-colors"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            Don't have an account?{' '}
            <button onClick={onToggle} className="text-blue-600 hover:text-blue-700 font-medium">
              Sign up
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function Register({ onToggle }: { onToggle: () => void }) {
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!firstName || !lastName) {
      setError('First and last name are required');
      return;
    }
    if (!inviteCode) {
      setError('Invite code is required');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    const { data: codeValidation } = await supabase.rpc('validate_invite_code', {
      p_code: inviteCode
    });

    if (!codeValidation || !codeValidation.valid) {
      setError(codeValidation?.error || 'Invalid invite code');
      setLoading(false);
      return;
    }

    const { data: authData, error: signUpError } = await signUp(email, password);

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    if (authData.user) {
      await supabase.from('users').insert({
        id: authData.user.id,
        first_name: firstName,
        last_name: lastName,
        access_key_id: codeValidation.key_id,
        subscription_status: 'active'
      });

      setSuccess(true);
    }
    setLoading(false);
  };

  if (success) {
    return (
      <div className="w-full max-w-md mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="text-center">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Account Created!</h2>
            <p className="text-gray-600 mb-6">Your account has been successfully created. You can now sign in.</p>
            <button
              onClick={onToggle}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700"
            >
              Go to Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="bg-white rounded-2xl shadow-xl p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Create Account</h1>
          <p className="text-gray-600">Join BrightforgeHub</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-2">
                First Name
              </label>
              <input
                id="firstName"
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="John"
              />
            </div>
            <div>
              <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-2">
                Last Name
              </label>
              <input
                id="lastName"
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Doe"
              />
            </div>
          </div>
          <div>
            <label htmlFor="inviteCode" className="block text-sm font-medium text-gray-700 mb-2">
              Invite Code
            </label>
            <input
              id="inviteCode"
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
              placeholder="FOUNDER-2025"
            />
            <p className="text-xs text-gray-500 mt-1">
              Use: FOUNDER-2025, BETA-ACCESS, TRIAL-USER, or FREE-STARTER
            </p>
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="At least 6 characters"
            />
          </div>
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Confirm your password"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:bg-blue-400 transition-colors"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            Already have an account?{' '}
            <button onClick={onToggle} className="text-blue-600 hover:text-blue-700 font-medium">
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function AuthPage() {
  const [showLogin, setShowLogin] = useState(true);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-amber-50 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">BrightforgeHub</h1>
          <p className="text-xl text-gray-600">Create compelling character backstories with AI</p>
        </div>
        {showLogin ? <Login onToggle={() => setShowLogin(false)} /> : <Register onToggle={() => setShowLogin(true)} />}
      </div>
    </div>
  );
}

function CharacterBuilder({ onComplete }: { onComplete: () => void }) {
  const { user } = useAuth();
  const { traits, loading: traitsLoading } = useTraits();
  const { weaknesses, loading: weaknessesLoading } = useWeaknesses();
  const { genres, loading: genresLoading } = useGenres();

  const [formData, setFormData] = useState({
    name: '',
    last_name: '',
    age: 25,
    sex: 'Male' as 'Male' | 'Female',
    sexuality: 'Straight' as 'Straight' | 'Lesbian' | 'Gay',
    nationality: '',
    origin_location: '',
    role: 'main' as 'main' | 'secondary',
    genre_id: '',
    subgenre_id: '',
    location_type: 'City',
    location_name: '',
    selected_traits: [] as string[],
    selected_weaknesses: [] as string[],
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!user) return;

    if (formData.selected_traits.length < 3) {
      setError('Please select at least 3 traits');
      return;
    }
    if (formData.selected_weaknesses.length < 3) {
      setError('Please select at least 3 weaknesses');
      return;
    }

    setSaving(true);
    setError('');

    const { error: saveError } = await supabase.from('characters').insert({
      user_id: user.id,
      name: formData.name,
      last_name: formData.last_name,
      age: formData.age,
      sex: formData.sex,
      sexuality: formData.sexuality,
      nationality: formData.nationality,
      origin_location: formData.origin_location,
      role: formData.role,
      genre_id: formData.genre_id || null,
      subgenre_id: formData.subgenre_id || null,
      location_type: formData.location_type,
      location_name: formData.location_name,
      traits: formData.selected_traits,
      weaknesses: formData.selected_weaknesses,
      is_main_character: formData.role === 'main',
    });

    if (saveError) {
      setError(saveError.message);
    } else {
      onComplete();
    }
    setSaving(false);
  };

  const toggleTrait = (trait: string) => {
    setFormData(prev => ({
      ...prev,
      selected_traits: prev.selected_traits.includes(trait)
        ? prev.selected_traits.filter(t => t !== trait)
        : [...prev.selected_traits, trait]
    }));
  };

  const toggleWeakness = (weakness: string) => {
    setFormData(prev => ({
      ...prev,
      selected_weaknesses: prev.selected_weaknesses.includes(weakness)
        ? prev.selected_weaknesses.filter(w => w !== weakness)
        : [...prev.selected_weaknesses, weakness]
    }));
  };

  if (traitsLoading || weaknessesLoading || genresLoading) {
    return <div className="text-center py-12">Loading character builder...</div>;
  }

  const selectedGenre = genres.find(g => g.id === formData.genre_id);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl shadow-lg p-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-8">Create New Character</h2>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Character's first name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
              <input
                type="text"
                value={formData.last_name}
                onChange={(e) => setFormData({...formData, last_name: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Character's last name"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Age</label>
              <input
                type="number"
                value={formData.age}
                onChange={(e) => setFormData({...formData, age: parseInt(e.target.value)})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                min="1"
                max="150"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Sex</label>
              <select
                value={formData.sex}
                onChange={(e) => setFormData({...formData, sex: e.target.value as 'Male' | 'Female'})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Sexuality</label>
              <select
                value={formData.sexuality}
                onChange={(e) => setFormData({...formData, sexuality: e.target.value as any})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="Straight">Straight</option>
                <option value="Lesbian">Lesbian</option>
                <option value="Gay">Gay</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Nationality</label>
              <input
                type="text"
                value={formData.nationality}
                onChange={(e) => setFormData({...formData, nationality: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., American, British"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Origin Location</label>
              <input
                type="text"
                value={formData.origin_location}
                onChange={(e) => setFormData({...formData, origin_location: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., New York, London"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Genre</label>
              <select
                value={formData.genre_id}
                onChange={(e) => setFormData({...formData, genre_id: e.target.value, subgenre_id: ''})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select a genre</option>
                {genres.map(genre => (
                  <option key={genre.id} value={genre.id}>{genre.name}</option>
                ))}
              </select>
            </div>
            {selectedGenre && selectedGenre.subgenres.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Subgenre</label>
                <select
                  value={formData.subgenre_id}
                  onChange={(e) => setFormData({...formData, subgenre_id: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select a subgenre</option>
                  {selectedGenre.subgenres.map(sub => (
                    <option key={sub.id} value={sub.id}>{sub.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Character Role</label>
            <div className="flex gap-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  value="main"
                  checked={formData.role === 'main'}
                  onChange={(e) => setFormData({...formData, role: e.target.value as 'main'})}
                  className="mr-2"
                />
                Main Character
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  value="secondary"
                  checked={formData.role === 'secondary'}
                  onChange={(e) => setFormData({...formData, role: e.target.value as 'secondary'})}
                  className="mr-2"
                />
                Secondary Character
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Select Traits (Choose at least 3, selected: {formData.selected_traits.length})
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-4">
              {traits.map(trait => (
                <button
                  key={trait}
                  onClick={() => toggleTrait(trait)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    formData.selected_traits.includes(trait)
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {trait}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Select Weaknesses (Choose at least 3, selected: {formData.selected_weaknesses.length})
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-4">
              {weaknesses.map(weakness => (
                <button
                  key={weakness}
                  onClick={() => toggleWeakness(weakness)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    formData.selected_weaknesses.includes(weakness)
                      ? 'bg-red-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {weakness}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-4 pt-6">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:bg-blue-400"
            >
              {saving ? 'Saving...' : 'Save Character'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Dashboard() {
  const { user, signOut } = useAuth();
  const [view, setView] = useState<'home' | 'create' | 'group' | 'backstory'>('home');
  const [characters, setCharacters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdmin, setShowAdmin] = useState(false);
  const [userLimits, setUserLimits] = useState<any>(null);

  useEffect(() => {
    loadCharacters();
    loadUserLimits();
  }, [user]);

  const loadCharacters = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('characters')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (data) setCharacters(data);
    setLoading(false);
  };

  const loadUserLimits = async () => {
    if (!user) return;
    const { data: userData } = await supabase
      .from('users')
      .select(`
        *,
        access_keys (
          character_limit,
          backstory_limit,
          group_limit
        )
      `)
      .eq('id', user.id)
      .single();

    if (userData) {
      setUserLimits({
        characters: {
          used: userData.characters_used || 0,
          limit: userData.access_keys?.character_limit || 0
        },
        backstories: {
          used: userData.backstories_used || 0,
          limit: userData.access_keys?.backstory_limit || 0
        },
        groups: {
          used: userData.groups_used || 0,
          limit: userData.access_keys?.group_limit || 0
        }
      });
    }
  };

  const handleSignOut = async () => {
    await signOut();
  };

  if (view === 'create') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-amber-50">
        <nav className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <button
                onClick={() => setView('home')}
                className="text-xl font-bold text-gray-900"
              >
                BrightforgeHub
              </button>
              <button
                onClick={handleSignOut}
                className="px-4 py-2 text-gray-700 hover:text-gray-900"
              >
                Sign Out
              </button>
            </div>
          </div>
        </nav>

        <main className="py-12 px-4 sm:px-6 lg:px-8">
          <CharacterBuilder onComplete={() => {
            setView('home');
            loadCharacters();
          }} />
        </main>
      </div>
    );
  }

  if (view === 'group') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-amber-50">
        <nav className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <button
                onClick={() => setView('home')}
                className="text-xl font-bold text-gray-900"
              >
                BrightforgeHub
              </button>
              <button
                onClick={handleSignOut}
                className="px-4 py-2 text-gray-700 hover:text-gray-900"
              >
                Sign Out
              </button>
            </div>
          </div>
        </nav>

        <main className="py-12 px-4 sm:px-6 lg:px-8">
          {user && <GroupBuilder user={user} onComplete={() => setView('home')} />}
        </main>
      </div>
    );
  }

  if (view === 'backstory') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-amber-50">
        <nav className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <button
                onClick={() => setView('home')}
                className="text-xl font-bold text-gray-900"
              >
                BrightforgeHub
              </button>
              <button
                onClick={handleSignOut}
                className="px-4 py-2 text-gray-700 hover:text-gray-900"
              >
                Sign Out
              </button>
            </div>
          </div>
        </nav>

        <main className="py-12 px-4 sm:px-6 lg:px-8">
          {user && <AIBackstory user={user} onComplete={() => setView('home')} />}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-amber-50">
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <span className="text-xl font-bold text-gray-900">BrightforgeHub</span>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setShowAdmin(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                title="Admin Panel"
              >
                <Key className="w-4 h-4" />
                Admin
              </button>
              <button
                onClick={handleSignOut}
                className="px-4 py-2 text-gray-700 hover:text-gray-900"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </nav>

      {showAdmin && <AdminPanel onClose={() => setShowAdmin(false)} />}

      <main className="py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome back, {user?.email}</h1>
            <p className="text-gray-600">Create and manage your character backstories</p>

            {userLimits && (
              <div className="mt-4 grid grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm font-medium text-blue-700 mb-1">Characters</p>
                  <p className="text-2xl font-bold text-blue-900">
                    {userLimits.characters.used} / {userLimits.characters.limit}
                  </p>
                  <p className="text-xs text-blue-600 mt-1">
                    {userLimits.characters.limit - userLimits.characters.used} remaining
                  </p>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-lg p-4">
                  <p className="text-sm font-medium text-purple-700 mb-1">Backstories</p>
                  <p className="text-2xl font-bold text-purple-900">
                    {userLimits.backstories.used} / {userLimits.backstories.limit}
                  </p>
                  <p className="text-xs text-purple-600 mt-1">
                    {userLimits.backstories.limit - userLimits.backstories.used} remaining
                  </p>
                </div>
                <div className="bg-gradient-to-br from-amber-50 to-amber-100 border border-amber-200 rounded-lg p-4">
                  <p className="text-sm font-medium text-amber-700 mb-1">Groups</p>
                  <p className="text-2xl font-bold text-amber-900">
                    {userLimits.groups.used} / {userLimits.groups.limit}
                  </p>
                  <p className="text-xs text-amber-600 mt-1">
                    {userLimits.groups.limit - userLimits.groups.used} remaining
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            <button
              onClick={() => setView('create')}
              className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow text-left"
            >
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Create Character</h3>
              <p className="text-sm text-gray-600">Build a detailed character profile</p>
            </button>

            <button
              onClick={() => setView('group')}
              className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow text-left"
            >
              <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center mb-4">
                <BookOpen className="w-6 h-6 text-amber-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Group Builder</h3>
              <p className="text-sm text-gray-600">Create character groups & relationships</p>
            </button>

            <button
              onClick={() => setView('backstory')}
              className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow text-left"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-purple-100 to-pink-100 rounded-lg flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">AI Backstory</h3>
              <p className="text-sm text-gray-600">Generate backstories with AI</p>
            </button>

            <div className="bg-white rounded-xl shadow-lg p-6 border-2 border-blue-200">
              <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center mb-4">
                <FileText className="w-6 h-6 text-slate-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">My Characters</h3>
              <p className="text-sm text-gray-600">
                {characters.length} character{characters.length !== 1 ? 's' : ''} saved
              </p>
              <p className="text-xs text-blue-600 mt-2">View below</p>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Your Characters</h2>
            {loading ? (
              <p className="text-gray-600">Loading characters...</p>
            ) : characters.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-600 mb-4">You haven't created any characters yet</p>
                <button
                  onClick={() => setView('create')}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
                >
                  Create Your First Character
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {characters.map((char) => (
                  <div key={char.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-all hover:border-blue-300">
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="text-lg font-bold text-gray-900">
                        {char.name} {char.last_name}
                      </h3>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        char.role === 'main'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {char.role === 'main' ? 'Main' : 'Secondary'}
                      </span>
                    </div>
                    <div className="space-y-2 text-sm text-gray-600 mb-4">
                      <p><strong>Age:</strong> {char.age} | <strong>Sex:</strong> {char.sex}</p>
                      {char.nationality && <p><strong>Nationality:</strong> {char.nationality}</p>}
                      {char.origin_location && <p><strong>From:</strong> {char.origin_location}</p>}
                    </div>
                    <div className="space-y-2">
                      <div>
                        <p className="text-xs font-semibold text-gray-500 mb-1">TRAITS</p>
                        <div className="flex flex-wrap gap-1">
                          {char.traits.slice(0, 3).map((trait: string, idx: number) => (
                            <span key={idx} className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded">
                              {trait}
                            </span>
                          ))}
                          {char.traits.length > 3 && (
                            <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                              +{char.traits.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-500 mb-1">WEAKNESSES</p>
                        <div className="flex flex-wrap gap-1">
                          {char.weaknesses.slice(0, 3).map((weakness: string, idx: number) => (
                            <span key={idx} className="px-2 py-1 bg-red-50 text-red-700 text-xs rounded">
                              {weakness}
                            </span>
                          ))}
                          {char.weaknesses.length > 3 && (
                            <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                              +{char.weaknesses.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function AppContent() {
  const { user, loading: authLoading } = useAuth();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-amber-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return <Dashboard />;
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
