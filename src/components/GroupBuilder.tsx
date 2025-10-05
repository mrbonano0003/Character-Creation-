import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

interface GroupBuilderProps {
  user: User;
  onComplete: () => void;
}

export function GroupBuilder({ user, onComplete }: GroupBuilderProps) {
  const [characters, setCharacters] = useState<any[]>([]);
  const [selectedCharacters, setSelectedCharacters] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [relationships, setRelationships] = useState<Array<{
    from_character_id: string;
    to_character_id: string;
    relationship_type: string;
    description: string;
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadCharacters();
  }, [user]);

  const loadCharacters = async () => {
    const { data } = await supabase
      .from('characters')
      .select('id, name, last_name')
      .eq('user_id', user.id);
    if (data) setCharacters(data);
    setLoading(false);
  };

  const toggleCharacter = (charId: string) => {
    setSelectedCharacters(prev =>
      prev.includes(charId)
        ? prev.filter(id => id !== charId)
        : [...prev, charId]
    );
  };

  const addRelationship = () => {
    if (selectedCharacters.length < 2) return;

    setRelationships([...relationships, {
      from_character_id: selectedCharacters[0],
      to_character_id: selectedCharacters[1],
      relationship_type: 'Friend',
      description: ''
    }]);
  };

  const updateRelationship = (index: number, field: string, value: string) => {
    const updated = [...relationships];
    updated[index] = { ...updated[index], [field]: value };
    setRelationships(updated);
  };

  const removeRelationship = (index: number) => {
    setRelationships(relationships.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!groupName) {
      setError('Please enter a group name');
      return;
    }
    if (selectedCharacters.length < 2) {
      setError('Please select at least 2 characters');
      return;
    }

    setSaving(true);
    setError('');

    const { data: groupData, error: groupError } = await supabase
      .from('groups')
      .insert({
        user_id: user.id,
        name: groupName,
        description: groupDescription
      })
      .select()
      .single();

    if (groupError || !groupData) {
      setError(groupError?.message || 'Failed to create group');
      setSaving(false);
      return;
    }

    const groupMembers = selectedCharacters.map(charId => ({
      group_id: groupData.id,
      character_id: charId
    }));

    await supabase.from('group_members').insert(groupMembers);

    if (relationships.length > 0) {
      const relationshipsToSave = relationships.map(rel => ({
        ...rel,
        group_id: groupData.id
      }));
      await supabase.from('character_relationships').insert(relationshipsToSave);
    }

    setSaving(false);
    onComplete();
  };

  const getCharacterName = (id: string) => {
    const char = characters.find(c => c.id === id);
    return char ? `${char.name} ${char.last_name}` : 'Unknown';
  };

  if (loading) {
    return <div className="text-center py-12">Loading characters...</div>;
  }

  if (characters.length < 2) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Group Builder</h2>
          <p className="text-gray-600 mb-4">
            You need at least 2 characters to create a group.
          </p>
          <button
            onClick={onComplete}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
          >
            Create More Characters
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl shadow-lg p-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-8">Create Character Group</h2>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        <div className="space-y-8">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Group Name
            </label>
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., The Fellowship, Avengers, Main Cast"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Group Description
            </label>
            <textarea
              value={groupDescription}
              onChange={(e) => setGroupDescription(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              rows={3}
              placeholder="Describe this group..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Select Characters (Choose at least 2, selected: {selectedCharacters.length})
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {characters.map(char => (
                <button
                  key={char.id}
                  onClick={() => toggleCharacter(char.id)}
                  className={`px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                    selectedCharacters.includes(char.id)
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {char.name} {char.last_name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block text-sm font-medium text-gray-700">
                Character Relationships (Optional)
              </label>
              <button
                onClick={addRelationship}
                disabled={selectedCharacters.length < 2}
                className="px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 disabled:bg-gray-400"
              >
                Add Relationship
              </button>
            </div>

            {relationships.length > 0 && (
              <div className="space-y-4">
                {relationships.map((rel, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          From Character
                        </label>
                        <select
                          value={rel.from_character_id}
                          onChange={(e) => updateRelationship(index, 'from_character_id', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        >
                          {selectedCharacters.map(charId => (
                            <option key={charId} value={charId}>
                              {getCharacterName(charId)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          To Character
                        </label>
                        <select
                          value={rel.to_character_id}
                          onChange={(e) => updateRelationship(index, 'to_character_id', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        >
                          {selectedCharacters.map(charId => (
                            <option key={charId} value={charId}>
                              {getCharacterName(charId)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="mt-3">
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Relationship Type
                      </label>
                      <select
                        value={rel.relationship_type}
                        onChange={(e) => updateRelationship(index, 'relationship_type', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      >
                        <option value="Friend">Friend</option>
                        <option value="Enemy">Enemy</option>
                        <option value="Family">Family</option>
                        <option value="Romantic">Romantic</option>
                        <option value="Rival">Rival</option>
                        <option value="Mentor">Mentor</option>
                        <option value="Ally">Ally</option>
                      </select>
                    </div>
                    <div className="mt-3">
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Description
                      </label>
                      <input
                        type="text"
                        value={rel.description}
                        onChange={(e) => updateRelationship(index, 'description', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        placeholder="Describe their relationship..."
                      />
                    </div>
                    <button
                      onClick={() => removeRelationship(index)}
                      className="mt-3 text-sm text-red-600 hover:text-red-700"
                    >
                      Remove Relationship
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-4 pt-6">
            <button
              onClick={onComplete}
              className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-300"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:bg-blue-400"
            >
              {saving ? 'Creating Group...' : 'Create Group'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
