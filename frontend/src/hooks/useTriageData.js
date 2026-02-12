import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const API_BASE = '/api';

async function fetchBugs(filters) {
  const params = new URLSearchParams();
  if (filters.priority) params.set('priority', filters.priority);
  if (filters.environment) params.set('environment', filters.environment);

  const response = await fetch(`${API_BASE}/bugs?${params}`);
  if (!response.ok) {
    throw new Error('Failed to fetch bugs');
  }
  const data = await response.json();
  return data.data;
}

async function fetchStats() {
  const response = await fetch(`${API_BASE}/stats`);
  if (!response.ok) {
    throw new Error('Failed to fetch stats');
  }
  const data = await response.json();
  return data.data;
}

async function updateBugApi(id, updates) {
  const response = await fetch(`${API_BASE}/bugs/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  if (!response.ok) {
    throw new Error('Failed to update bug');
  }
  const data = await response.json();
  return data.data;
}

export function useTriageData(filters = {}) {
  const queryClient = useQueryClient();

  // Fetch bugs
  const bugsQuery = useQuery({
    queryKey: ['bugs', filters],
    queryFn: () => fetchBugs(filters),
  });

  // Fetch stats
  const statsQuery = useQuery({
    queryKey: ['stats'],
    queryFn: fetchStats,
  });

  // Update bug mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, updates }) => updateBugApi(id, updates),
    onSuccess: () => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['bugs'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });

  return {
    bugs: bugsQuery.data || [],
    stats: statsQuery.data || null,
    isLoading: bugsQuery.isLoading || statsQuery.isLoading,
    error: bugsQuery.error || statsQuery.error,
    updateBug: (id, updates) => updateMutation.mutate({ id, updates }),
    isUpdating: updateMutation.isPending,
  };
}
