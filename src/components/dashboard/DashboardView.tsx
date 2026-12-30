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
  const totalElements = projects.reduce((sum, p) => sum + (p.elementCount || 0), 0);
  const totalLevels = projects.reduce((sum, p) => sum + (p.pageCount || 1), 0);

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await onCreateProject({
        name: newName.trim() || 'Untitled Floor Plan',
        category: newCategory,
        unit: newUnit,
      });
      setNewName('');
      setShowNewModal(false);
    } finally {
      setCreating(false);
    }
  };

  const handleDuplicate = async (project: ProjectSummary) => {
    try {
      await api.duplicateProject(project.id);
      await onRefreshProjects();
      onNotify('success', `Duplicated ${project.name}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not duplicate project.');
    }
  };

  const handleRenameSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!renaming || !renameValue.trim()) return;
    try {
      await api.updateProject(renaming.id, { name: renameValue.trim() });
      await onRefreshProjects();
      onNotify('success', `Renamed project to ${renameValue.trim()}.`);
      setRenaming(null);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not rename project.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleting) return;
    try {
      await api.deleteProject(deleting.id);
      await onRefreshProjects();
      onNotify('success', `Deleted ${deleting.name}.`);
      setDeleting(null);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not delete project.');
    }
  };

  const handleImportFile = async (file: File | null) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      onNotify('error', 'Import failed. File exceeds 8 MB limit.');
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await api.importProject(parsed);
      await onRefreshProjects();
      onNotify('success', `Imported ${res.project.name}.`);
      onOpenProject(res.project.id);
    } catch {
      onNotify('error', 'Import failed. Upload a valid PlanCraft JSON file.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({
        name: profName.trim(),
        studioName: profStudio.trim(),
        role: profRole.trim(),
        currentPassword: nextPass ? currPass : undefined,
        newPassword: nextPass || undefined,
      });
      onUserUpdate(res.user);
      setCurrPass('');
      setNextPass('');
      onNotify('success', 'Profile settings saved.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePreferencesSave = async (e: FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const res = await api.updatePreferences(localPrefs);
      onPreferencesUpdate(res.preferences);
      onNotify('success', 'Editor preferences updated.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not update preferences.');
