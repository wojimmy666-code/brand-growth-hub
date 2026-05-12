'use client';

import { useEffect } from 'react';

type ProjectVisit = {
  id: string;
  name: string;
  industry?: string | null;
  status: 'active' | 'archived';
  accountCount?: number;
  contentTaskCount?: number;
  calendarItemCount?: number;
  href: string;
  updatedAt: string;
};

type Props = {
  project: ProjectVisit;
};

const STORAGE_KEY = 'bgh_recent_projects';
const MAX_RECENT = 5;

export function ProjectVisitTracker({ project }: Props) {
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as ProjectVisit[]) : [];
      const next = [
        project,
        ...parsed.filter((item) => item.id !== project.id)
      ].slice(0, MAX_RECENT);

      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore localStorage errors in constrained browsers.
    }
  }, [project]);

  return null;
}
