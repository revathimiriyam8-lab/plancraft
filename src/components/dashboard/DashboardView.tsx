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
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EAE6DC] text-[#282A29] flex flex-col lg:flex-row">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => handleImportFile(e.target.files?.[0] ?? null)}
      />

      <aside className="w-full lg:w-64 bg-[#F5F2EB] border-b lg:border-b-0 lg:border-r border-[#D4CEC0] flex flex-col justify-between p-4 shrink-0">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center gap-2.5 px-2 py-2 mb-6 w-full text-left rounded-lg hover:bg-[#EAE6DC] transition-colors"
          >
            <BrandMark size={24} />
            <span className="title-3 font-semibold text-[#282A29]">PlanCraft</span>
          </button>

          <nav aria-label="Workspace navigation" className="flex lg:flex-col gap-1 overflow-x-auto">
            {[
              { id: 'projects' as DashTab, label: 'Projects', icon: FolderOpen },
              { id: 'templates' as DashTab, label: 'Templates', icon: SquaresFour },
              { id: 'settings' as DashTab, label: 'Settings', icon: GearSix },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setCategoryFilter('All');
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg button-sm whitespace-nowrap shrink-0 transition-colors duration-300 ${
                    active
                      ? 'bg-[#282A29] text-[#FBF9F5]'
                      : 'text-[#4D4B46] hover:bg-[#EAE6DC] hover:text-[#282A29]'
                  }`}
                >
                  <Icon size={18} weight="regular" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex flex-col gap-3 pt-4 mt-6 border-t border-[#D4CEC0]">
          <div className="px-2">
            <p className="body-4 text-[#282A29] truncate">{user.name}</p>
            <p className="caption-5 text-[#66625A] truncate">{user.studioName}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#4D4B46] hover:bg-[#EAE6DC] hover:text-[#282A29] button-sm transition-colors"
          >
            <SignOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-5 md:p-8 lg:p-10">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div>
              <p className="caption-3 text-[#964933] mb-1">{user.studioName}</p>
              <h1 className="heading-3 text-[#282A29]">
                {tab === 'projects'
                  ? 'Project library'
                  : tab === 'templates'
                  ? 'Templates gallery'
                  : 'Profile and preferences'}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {tab === 'projects' && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#FBF9F5] border border-[#D4CEC0] text-[#282A29] hover:bg-[#F5F2EB] button-sm transition-colors whitespace-nowrap"
                >
                  <UploadSimple size={16} />
                  <span>Import JSON</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#9E4F38] text-[#FBF9F5] hover:bg-[#87412D] active:scale-[0.98] button-sm transition-all whitespace-nowrap"
              >
                <Plus size={16} />
                <span>New floor plan</span>
