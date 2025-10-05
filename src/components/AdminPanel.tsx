import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Key, Plus, X } from 'lucide-react';

interface AdminPanelProps {
  onClose: () => void;
}

export function AdminPanel({ onClose }: AdminPanelProps) {
  const [inviteCodes, setInviteCodes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newCode, setNewCode] = useState({
    code: '',
    max_uses: 10,
    character_limit: 10,
    backstory_limit: 10,
    group_limit: 3,
    expires_days: 365
  });

  useEffect(() => {
    loadInviteCodes();
  }, []);

  const loadInviteCodes = async () => {
    const { data } = await supabase
      .from('access_keys')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setInviteCodes(data);
    setLoading(false);
  };

  const createInviteCode = async () => {
    if (!newCode.code) {
      alert('Code is required');
      return;
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + newCode.expires_days);

    const { error } = await supabase.from('access_keys').insert({
      key_value: newCode.code.toUpperCase(),
      max_uses: newCode.max_uses,
      character_limit: newCode.character_limit,
      backstory_limit: newCode.backstory_limit,
      group_limit: newCode.group_limit,
      expires_at: expiresAt.toISOString(),
      is_active: true
    });

    if (error) {
      alert('Error: ' + error.message);
    } else {
      setShowCreate(false);
      setNewCode({
        code: '',
        max_uses: 10,
        character_limit: 10,
        backstory_limit: 10,
        group_limit: 3,
        expires_days: 365
      });
      loadInviteCodes();
    }
  };

  const toggleActive = async (id: string, currentState: boolean) => {
    await supabase
      .from('access_keys')
      .update({ is_active: !currentState })
      .eq('id', id);
    loadInviteCodes();
  };

  if (loading) {
    return <div className="p-8 text-center">Loading...</div>;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <Key className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Admin Panel</h2>
              <p className="text-sm text-gray-600">Manage invite codes and access</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-100px)]">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Invite Codes</h3>
              <p className="text-sm text-gray-600">{inviteCodes.length} total codes</p>
            </div>
            <button
              onClick={() => setShowCreate(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Create New Code
            </button>
          </div>

          {showCreate && (
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-6 mb-6">
              <h4 className="font-bold text-gray-900 mb-4">Create New Invite Code</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Code
                  </label>
                  <input
                    type="text"
                    value={newCode.code}
                    onChange={(e) => setNewCode({ ...newCode, code: e.target.value.toUpperCase() })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    placeholder="MY-CODE-2025"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Max Uses
                  </label>
                  <input
                    type="number"
                    value={newCode.max_uses}
                    onChange={(e) => setNewCode({ ...newCode, max_uses: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Character Limit
                  </label>
                  <input
                    type="number"
                    value={newCode.character_limit}
                    onChange={(e) => setNewCode({ ...newCode, character_limit: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Backstory Limit
                  </label>
                  <input
                    type="number"
                    value={newCode.backstory_limit}
                    onChange={(e) => setNewCode({ ...newCode, backstory_limit: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Group Limit
                  </label>
                  <input
                    type="number"
                    value={newCode.group_limit}
                    onChange={(e) => setNewCode({ ...newCode, group_limit: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Expires In (days)
                  </label>
                  <input
                    type="number"
                    value={newCode.expires_days}
                    onChange={(e) => setNewCode({ ...newCode, expires_days: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-4">
                <button
                  onClick={createInviteCode}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
                >
                  Create Code
                </button>
                <button
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="grid gap-4">
            {inviteCodes.map((code) => (
              <div
                key={code.id}
                className={`border-2 rounded-lg p-4 ${ code.is_active ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50 opacity-60'}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <code className="text-lg font-bold text-gray-900 font-mono bg-white px-3 py-1 rounded border">
                        {code.key_value}
                      </code>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${code.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                        {code.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600">Usage</p>
                        <p className="font-bold text-gray-900">{code.current_uses} / {code.max_uses}</p>
                      </div>
                      <div>
                        <p className="text-gray-600">Characters</p>
                        <p className="font-bold text-gray-900">{code.character_limit}</p>
                      </div>
                      <div>
                        <p className="text-gray-600">Backstories</p>
                        <p className="font-bold text-gray-900">{code.backstory_limit}</p>
                      </div>
                      <div>
                        <p className="text-gray-600">Groups</p>
                        <p className="font-bold text-gray-900">{code.group_limit}</p>
                      </div>
                    </div>

                    <div className="mt-3 text-xs text-gray-600">
                      <p>Created: {new Date(code.created_at).toLocaleDateString()}</p>
                      {code.expires_at && (
                        <p>Expires: {new Date(code.expires_at).toLocaleDateString()}</p>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => toggleActive(code.id, code.is_active)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium ${code.is_active ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-green-100 text-green-700 hover:bg-green-200'}`}
                  >
                    {code.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
