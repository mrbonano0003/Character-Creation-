import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export function useTraits() {
  const [traits, setTraits] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTraits();
  }, []);

  const loadTraits = async () => {
    const { data } = await supabase
      .from('traits')
      .select('name')
      .eq('category', 'trait')
      .order('name');
    if (data) {
      setTraits(data.map(t => t.name));
    }
    setLoading(false);
  };

  return { traits, loading };
}

export function useWeaknesses() {
  const [weaknesses, setWeaknesses] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWeaknesses();
  }, []);

  const loadWeaknesses = async () => {
    const { data } = await supabase
      .from('traits')
      .select('name')
      .eq('category', 'weakness')
      .order('name');
    if (data) {
      setWeaknesses(data.map(w => w.name));
    }
    setLoading(false);
  };

  return { weaknesses, loading };
}

export function useGenres() {
  const [genres, setGenres] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadGenres();
  }, []);

  const loadGenres = async () => {
    const { data } = await supabase
      .from('genres')
      .select('*')
      .order('name');
    if (data) {
      const mainGenres = data.filter(g => g.level === 0);
      const genresWithSubs = mainGenres.map(genre => ({
        ...genre,
        subgenres: data.filter(g => g.parent_id === genre.id)
      }));
      setGenres(genresWithSubs);
    }
    setLoading(false);
  };

  return { genres, loading };
}
