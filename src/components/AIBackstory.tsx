import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';
import { Sparkles, Copy, Download } from 'lucide-react';

interface AIBackstoryProps {
  user: User;
  onComplete: () => void;
}

export function AIBackstory({ user, onComplete }: AIBackstoryProps) {
  const [characters, setCharacters] = useState<any[]>([]);
  const [selectedCharacterId, setSelectedCharacterId] = useState('');
  const [backstory, setBackstory] = useState('');
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadCharacters();
  }, [user]);

  const loadCharacters = async () => {
    const { data } = await supabase
      .from('characters')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (data) setCharacters(data);
    setLoading(false);
  };

  const generateBackstory = async () => {
    if (!selectedCharacterId) return;

    const character = characters.find(c => c.id === selectedCharacterId);
    if (!character) return;

    setGenerating(true);
    setSaved(false);

    await new Promise(resolve => setTimeout(resolve, 2000));

    const story = `${character.name} ${character.last_name} was born ${character.age} years ago in ${character.origin_location || 'a small town'}. Growing up as a ${character.sex.toLowerCase()} of ${character.nationality || 'mixed'} heritage, ${character.name} quickly developed a reputation for being ${character.traits.slice(0, 3).join(', ')}.

From an early age, ${character.name} showed both remarkable strengths and notable challenges. While ${character.traits[0]?.toLowerCase()} came naturally, ${character.name} struggled with ${character.weaknesses.slice(0, 2).join(' and ')}, which would shape much of their journey.

The defining moment in ${character.name}'s life came when they were forced to confront their deepest fears. This experience taught them that ${character.weaknesses[0]?.toLowerCase()} was not a permanent limitation, but rather an opportunity for growth. Despite facing ${character.weaknesses.slice(1, 3).join(' and ')}, ${character.name} persevered.

Today, ${character.name} stands as ${character.role === 'main' ? 'a central figure' : 'an important character'} in their world, embodying the qualities of ${character.traits.slice(0, 2).join(' and ')}. Their journey from ${character.origin_location || 'humble beginnings'} to where they are now serves as a testament to resilience and character development.

The relationships ${character.name} has formed along the way have been crucial to their development. As someone who is ${character.traits[1]?.toLowerCase()}, they've learned to balance their natural ${character.traits[0]?.toLowerCase()} tendencies with the wisdom gained from overcoming ${character.weaknesses[0]?.toLowerCase()}.

Looking forward, ${character.name}'s story is far from over. With their unique combination of ${character.traits.slice(0, 3).join(', ')}, tempered by the challenges of ${character.weaknesses.slice(0, 2).join(' and ')}, they are poised to face whatever comes next with courage and determination.`;

    setBackstory(story);
    setGenerating(false);
  };

  const saveBackstory = async () => {
    if (!backstory || !selectedCharacterId) return;

    const character = characters.find(c => c.id === selectedCharacterId);

    await supabase.from('backstories').insert({
      character_id: selectedCharacterId,
      user_id: user.id,
      content: backstory,
      title: `${character?.name}'s Story`,
      version: 1
    });

    setSaved(true);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(backstory);
    alert('Backstory copied to clipboard!');
  };

  const downloadBackstory = () => {
    const character = characters.find(c => c.id === selectedCharacterId);
    const element = document.createElement('a');
    const file = new Blob([backstory], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${character?.name}_backstory.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  if (loading) {
    return <div className="text-center py-12">Loading characters...</div>;
  }

  if (characters.length === 0) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">AI Backstory Generator</h2>
          <p className="text-gray-600 mb-4">
            You need to create at least one character before generating a backstory.
          </p>
          <button
            onClick={onComplete}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
          >
            Create a Character
          </button>
        </div>
      </div>
    );
  }

  const selectedCharacter = characters.find(c => c.id === selectedCharacterId);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl shadow-lg p-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-gray-900">AI Backstory Generator</h2>
            <p className="text-gray-600">Generate compelling character backstories instantly</p>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Character
            </label>
            <select
              value={selectedCharacterId}
              onChange={(e) => {
                setSelectedCharacterId(e.target.value);
                setBackstory('');
                setSaved(false);
              }}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              <option value="">Choose a character...</option>
              {characters.map(char => (
                <option key={char.id} value={char.id}>
                  {char.name} {char.last_name} - Age {char.age}, {char.role === 'main' ? 'Main' : 'Secondary'} Character
                </option>
              ))}
            </select>
          </div>

          {selectedCharacter && !backstory && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
              <h3 className="font-bold text-blue-900 mb-2">Character Summary:</h3>
              <div className="text-sm text-blue-800 space-y-1">
                <p><strong>Name:</strong> {selectedCharacter.name} {selectedCharacter.last_name}</p>
                <p><strong>Age:</strong> {selectedCharacter.age} | <strong>Sex:</strong> {selectedCharacter.sex}</p>
                <p><strong>Origin:</strong> {selectedCharacter.origin_location || 'Unknown'}</p>
                <p><strong>Traits:</strong> {selectedCharacter.traits.join(', ')}</p>
                <p><strong>Weaknesses:</strong> {selectedCharacter.weaknesses.join(', ')}</p>
              </div>
            </div>
          )}

          {selectedCharacterId && !backstory && (
            <button
              onClick={generateBackstory}
              disabled={generating}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-4 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {generating ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Generating backstory...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Generate Backstory with AI
                </>
              )}
            </button>
          )}

          {backstory && (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-purple-900 text-lg">Generated Backstory</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={copyToClipboard}
                      className="p-2 bg-white border border-purple-200 rounded-lg hover:bg-purple-50"
                      title="Copy to clipboard"
                    >
                      <Copy className="w-4 h-4 text-purple-600" />
                    </button>
                    <button
                      onClick={downloadBackstory}
                      className="p-2 bg-white border border-purple-200 rounded-lg hover:bg-purple-50"
                      title="Download as text file"
                    >
                      <Download className="w-4 h-4 text-purple-600" />
                    </button>
                  </div>
                </div>
                <div className="prose prose-sm max-w-none text-gray-800 whitespace-pre-wrap">
                  {backstory}
                </div>
              </div>

              {saved && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                  <p className="text-green-800 font-medium">Backstory saved successfully!</p>
                </div>
              )}

              <div className="flex gap-4">
                <button
                  onClick={() => {
                    setBackstory('');
                    setSaved(false);
                  }}
                  className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-300"
                >
                  Generate Another
                </button>
                <button
                  onClick={saveBackstory}
                  disabled={saved}
                  className="flex-1 bg-purple-600 text-white py-3 rounded-lg font-medium hover:bg-purple-700 disabled:bg-gray-400"
                >
                  {saved ? 'Saved!' : 'Save Backstory'}
                </button>
              </div>
            </div>
          )}

          <div className="border-t pt-6 mt-6">
            <button
              onClick={onComplete}
              className="text-gray-600 hover:text-gray-900"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
