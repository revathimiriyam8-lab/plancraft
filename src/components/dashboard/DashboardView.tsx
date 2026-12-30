import { useRef, useState, type FormEvent } from 'react';
import {
  Copy,
  DownloadSimple,
  FolderOpen,
  GearSix,
  GridFour,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  SignOut,
  SquaresFour,
  Trash,
  UploadSimple,
  User,
  X,
} from '@phosphor-icons/react';
import type {
  EditorPreferences,
  PlanTemplate,
  ProjectSummary,
  UserProfile,
} from '../../types/plan.ts';
import { api } from '../../api/client.ts';
import { formatArea, formatRelativeDate } from '../../utils/geometry.ts';
import { BrandMark } from '../ui/BrandMark.tsx';
import { PlanThumbnail } from '../ui/PlanThumbnail.tsx';

type DashTab = 'projects' | 'templates' | 'settings';

interface DashboardViewProps {
  user: UserProfile;
  projects: ProjectSummary[];
  templates: PlanTemplate[];
  preferences: EditorPreferences;
  loading: boolean;
  onRefreshProjects: () => Promise<void>;
  onOpenProject: (projectId: string) => void;
  onCreateProject: (opts: { name?: string; category?: string; unit?: 'ft' | 'm'; templateId?: string }) => Promise<void>;
  onUserUpdate: (user: UserProfile) => void;
  onPreferencesUpdate: (prefs: EditorPreferences) => void;
  onLogout: () => Promise<void>;
  onBackHome: () => void;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

const CATEGORIES = ['All', 'Residential', 'Apartment', 'Studio', 'Office', 'Commercial', 'Custom'];

export function DashboardView({
  user,
  projects,
  templates,
  preferences,
  loading,
  onRefreshProjects,
  onOpenProject,
  onCreateProject,
  onUserUpdate,
  onPreferencesUpdate,
  onLogout,
  onBackHome,
  onNotify,
}: DashboardViewProps) {
  const [tab, setTab] = useState<DashTab>('projects');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showNewModal, setShowNewModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Residential');
  const [newUnit, setNewUnit] = useState<'ft' | 'm'>(preferences.unit);
  const [creating, setCreating] = useState(false);

  const [renaming, setRenaming] = useState<ProjectSummary | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleting, setDeleting] = useState<ProjectSummary | null>(null);

  const [profName, setProfName] = useState(user.name);
  const [profStudio, setProfStudio] = useState(user.studioName);
  const [profRole, setProfRole] = useState(user.role);
  const [currPass, setCurrPass] = useState('');
  const [nextPass, setNextPass] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [localPrefs, setLocalPrefs] = useState<EditorPreferences>(preferences);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredProjects = projects.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || p.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const filteredTemplates = templates.filter((t) => {
    const matchesCategory = categoryFilter === 'All' || t.category === categoryFilter;
    const matchesSearch =
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const totalAreaPx = projects.reduce((sum, p) => sum + (p.totalAreaPx || 0), 0);
