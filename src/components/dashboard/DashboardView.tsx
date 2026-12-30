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
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FBF9F5] border border-[#D4CEC0] text-[#4D4B46] button-sm"
              >
                <SignOut size={15} />
                <span>Sign out</span>
              </button>
            </div>
          </div>

          {tab === 'projects' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
                {[
                  { label: 'Active projects', value: String(projects.length) },
                  { label: 'Total drafted area', value: formatArea(totalAreaPx, preferences.unit) },
                  { label: 'Drawing levels', value: String(totalLevels) },
                  { label: 'Saved elements', value: totalElements.toLocaleString() },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="p-4 rounded-xl bg-[#FBF9F5] border border-[#D4CEC0]"
                  >
                    <p className="caption-4 text-[#66625A] mb-1">{stat.label}</p>
                    <p className="heading-5 text-[#282A29] tabular-nums">{stat.value}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6">
                <div className="relative max-w-sm w-full">
                  <MagnifyingGlass
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#66625A]"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search projects..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FBF9F5] border border-[#D4CEC0] text-[#282A29] placeholder:text-[#8E8677] body-6"
                  />
                </div>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#DFDAD0] overflow-x-auto">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3 py-1.5 rounded-md button-xsm whitespace-nowrap shrink-0 transition-colors ${
                        categoryFilter === cat
                          ? 'bg-[#FBF9F5] text-[#282A29]'
                          : 'text-[#5B554B] hover:text-[#282A29]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] p-2">
                      <div className="h-44 rounded-lg skeleton-block" />
                      <div className="p-4 flex flex-col gap-2">
                        <div className="h-4 w-24 rounded skeleton-block" />
                        <div className="h-5 w-48 rounded skeleton-block" />
                        <div className="h-4 w-32 rounded skeleton-block" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredProjects.length === 0 ? (
                <div className="rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] p-12 text-center flex flex-col items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#EAE6DC] border border-[#D4CEC0] flex items-center justify-center text-[#4D4B46]">
                    <GridFour size={24} />
                  </div>
                  <div className="max-w-sm">
                    <h2 className="heading-6 text-[#282A29] mb-1">
                      {projects.length === 0 ? 'Create your first floor plan' : 'No matching projects'}
                    </h2>
                    <p className="body-6 text-[#66625A]">
                      {projects.length === 0
                        ? 'Start on a blank drafting grid or pick a ready residential or studio layout from templates.'
                        : 'Adjust your search term or category filter to see other saved plans.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewModal(true)}
                      className="px-4 py-2 rounded-lg bg-[#9E4F38] text-[#FBF9F5] button-sm hover:bg-[#87412D]"
                    >
                      New blank plan
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('templates')}
                      className="px-4 py-2 rounded-lg bg-[#EAE6DC] text-[#282A29] button-sm hover:bg-[#DDD7C9]"
                    >
                      Browse templates
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredProjects.map((project) => (
                    <article
                      key={project.id}
                      className="rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] p-2 flex flex-col hover:border-[#B9B1A0] transition-colors duration-300"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenProject(project.id)}
                        className="h-44 w-full rounded-lg overflow-hidden border border-[#E2DCD0] block text-left"
                      >
                        <PlanThumbnail elements={project.previewElements ?? []} />
                      </button>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                        <div>
                          <p className="caption-4 text-[#66625A] mb-1 tabular-nums">
                            {project.category} · {formatArea(project.totalAreaPx, project.unit)}
                          </p>
                          <button
                            type="button"
                            onClick={() => onOpenProject(project.id)}
                            className="title-2 text-[#282A29] hover:text-[#964933] transition-colors text-left block w-full truncate"
                          >
                            {project.name}
                          </button>
                          <p className="caption-5 text-[#7A7264] mt-1 tabular-nums">
                            Updated {formatRelativeDate(project.updatedAt)} · {project.elementCount} items
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E2DCD0]">
                          <button
                            type="button"
                            onClick={() => onOpenProject(project.id)}
                            className="px-3 py-1.5 rounded-md bg-[#282A29] text-[#FBF9F5] hover:bg-[#1B1C1B] button-xsm transition-colors"
                          >
                            Open editor
                          </button>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setRenaming(project);
                                setRenameValue(project.name);
                              }}
                              title="Rename project"
                              aria-label={`Rename ${project.name}`}
                              className="p-1.5 rounded-md text-[#4D4B46] hover:bg-[#EAE6DC]"
                            >
                              <PencilSimple size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicate(project)}
                              title="Duplicate project"
                              aria-label={`Duplicate ${project.name}`}
                              className="p-1.5 rounded-md text-[#4D4B46] hover:bg-[#EAE6DC]"
                            >
                              <Copy size={15} />
                            </button>
                            <a
                              href={`/api/projects/${project.id}/export`}
                              title="Download JSON backup"
                              aria-label={`Export ${project.name} JSON`}
                              className="p-1.5 rounded-md text-[#4D4B46] hover:bg-[#EAE6DC]"
                            >
                              <DownloadSimple size={15} />
                            </a>
                            <button
                              type="button"
                              onClick={() => setDeleting(project)}
                              title="Delete project"
                              aria-label={`Delete ${project.name}`}
                              className="p-1.5 rounded-md text-[#9B2F2F] hover:bg-[#F8E5E3]"
                            >
                              <Trash size={15} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'templates' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#DFDAD0] overflow-x-auto">
                  {['All', 'Residential', 'Apartment', 'Studio', 'Office', 'Commercial'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3 py-1.5 rounded-md button-xsm whitespace-nowrap shrink-0 transition-colors ${
                        categoryFilter === cat
                          ? 'bg-[#FBF9F5] text-[#282A29]'
                          : 'text-[#5B554B] hover:text-[#282A29]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredTemplates.map((tpl) => (
                  <article
                    key={tpl.id}
                    className="rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] p-2 flex flex-col"
                  >
                    <div className="h-44 rounded-lg overflow-hidden border border-[#E2DCD0]">
                      <PlanThumbnail elements={tpl.elements} />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <p className="caption-4 text-[#66625A] mb-1 tabular-nums">
                          {tpl.category} · {tpl.areaLabel}
                        </p>
                        <h3 className="title-2 text-[#282A29] mb-1">{tpl.name}</h3>
                        <p className="body-6 text-[#4D4B46]">{tpl.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onCreateProject({
                            name: tpl.name,
                            category: tpl.category,
                            unit: tpl.unit,
                            templateId: tpl.id,
                          })
                        }
                        className="w-full py-2 px-3 rounded-lg bg-[#282A29] text-[#FBF9F5] hover:bg-[#1B1C1B] button-sm transition-colors"
                      >
                        Use template
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {tab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={handleProfileSave}
                className="rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] p-6 flex flex-col gap-4"
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <div className="w-9 h-9 rounded-lg bg-[#EAE6DC] flex items-center justify-center">
                    <User size={18} />
                  </div>
                  <div>
                    <h2 className="heading-6 text-[#282A29]">Account profile</h2>
                    <p className="caption-5 text-[#66625A]">{user.email}</p>
                  </div>
                </div>

                <div>
                  <label htmlFor="prof-name" className="block caption-3 text-[#4D4B46] mb-1.5">
                    Full name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    required
                    className="w-full px-3.5 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6"
                  />
                </div>
                <div>
                  <label htmlFor="prof-studio" className="block caption-3 text-[#4D4B46] mb-1.5">
                    Studio name
                  </label>
                  <input
                    id="prof-studio"
                    type="text"
                    value={profStudio}
                    onChange={(e) => setProfStudio(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6"
                  />
                </div>
                <div>
                  <label htmlFor="prof-role" className="block caption-3 text-[#4D4B46] mb-1.5">
                    Role
                  </label>
                  <input
                    id="prof-role"
                    type="text"
                    value={profRole}
                    onChange={(e) => setProfRole(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6"
                  />
                </div>

                <div className="h-px bg-[#E2DCD0] my-2" />
                <p className="caption-3 text-[#4D4B46]">Change password (optional)</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="password"
                    value={currPass}
                    onChange={(e) => setCurrPass(e.target.value)}
                    placeholder="Current password"
                    className="w-full px-3.5 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6"
                  />
                  <input
                    type="password"
                    value={nextPass}
                    onChange={(e) => setNextPass(e.target.value)}
                    placeholder="New password (8+ chars)"
                    className="w-full px-3.5 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-4 py-2 rounded-lg bg-[#282A29] text-[#FBF9F5] hover:bg-[#1B1C1B] disabled:opacity-60 button-sm"
                  >
                    {savingProfile ? 'Saving...' : 'Save profile'}
                  </button>
                </div>
              </form>

              <form
                onSubmit={handlePreferencesSave}
                className="rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] p-6 flex flex-col gap-4"
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <div className="w-9 h-9 rounded-lg bg-[#EAE6DC] flex items-center justify-center">
                    <GearSix size={18} />
                  </div>
                  <div>
                    <h2 className="heading-6 text-[#282A29]">Default editor preferences</h2>
                    <p className="caption-5 text-[#66625A]">Applied to new floor plan sessions</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="pref-unit" className="block caption-3 text-[#4D4B46] mb-1.5">
                      Measurement unit
                    </label>
                    <select
                      id="pref-unit"
                      value={localPrefs.unit}
                      onChange={(e) => setLocalPrefs({ ...localPrefs, unit: e.target.value as 'ft' | 'm' })}
                      className="w-full px-3 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6"
                    >
                      <option value="ft">Feet & inches (ft)</option>
                      <option value="m">Metric (m)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pref-gridstyle" className="block caption-3 text-[#4D4B46] mb-1.5">
                      Grid style
                    </label>
                    <select
                      id="pref-gridstyle"
                      value={localPrefs.gridStyle}
                      onChange={(e) => setLocalPrefs({ ...localPrefs, gridStyle: e.target.value as 'lines' | 'dots' })}
                      className="w-full px-3 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6"
                    >
                      <option value="lines">Drafting lines</option>
                      <option value="dots">Precision dots</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="pref-grid" className="block caption-3 text-[#4D4B46] mb-1.5">
                      Grid spacing (px)
                    </label>
                    <input
                      id="pref-grid"
                      type="number"
                      min={10}
                      max={60}
                      step={5}
                      value={localPrefs.gridSpacing}
                      onChange={(e) => setLocalPrefs({ ...localPrefs, gridSpacing: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6 tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="pref-wall" className="block caption-3 text-[#4D4B46] mb-1.5">
                      Wall thickness (px)
                    </label>
                    <input
                      id="pref-wall"
                      type="number"
                      min={4}
                      max={24}
                      value={localPrefs.defaultWallThickness}
                      onChange={(e) => setLocalPrefs({ ...localPrefs, defaultWallThickness: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6 tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  {[
                    { key: 'snapToGrid' as const, label: 'Snap to grid' },
                    { key: 'snapToWalls' as const, label: 'Snap to walls' },
                    { key: 'showGrid' as const, label: 'Show grid' },
                    { key: 'showRulers' as const, label: 'Show rulers' },
                    { key: 'showDimensions' as const, label: 'Show dimensions' },
                    { key: 'showAreaLabels' as const, label: 'Show room areas' },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F5F2EB] border border-[#E2DCD0] cursor-pointer caption-1 text-[#282A29]"
                    >
                      <input
                        type="checkbox"
                        checked={localPrefs[item.key]}
                        onChange={(e) =>
                          setLocalPrefs({ ...localPrefs, [item.key]: e.target.checked })
                        }
                        className="accent-[#9E4F38] w-4 h-4"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingPrefs}
                    className="px-4 py-2 rounded-lg bg-[#9E4F38] text-[#FBF9F5] hover:bg-[#87412D] disabled:opacity-60 button-sm"
                  >
                    {savingPrefs ? 'Saving...' : 'Save preferences'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </main>

      {showNewModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create new floor plan"
          className="fixed inset-0 z-50 bg-[#171817]/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowNewModal(false)}
        >
          <form
            onSubmit={handleCreateSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="heading-6 text-[#282A29]">New floor plan project</h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                aria-label="Close"
                className="p-1.5 rounded-lg hover:bg-[#EAE6DC]"
              >
                <X size={16} />
              </button>
            </div>

            <div>
              <label htmlFor="new-name" className="block caption-3 text-[#4D4B46] mb-1.5">
                Project name
              </label>
              <input
                id="new-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Oakridge Residence"
                required
                className="w-full px-3.5 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="new-cat" className="block caption-3 text-[#4D4B46] mb-1.5">
                  Category
                </label>
                <select
                  id="new-cat"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6"
                >
                  {['Residential', 'Apartment', 'Studio', 'Office', 'Commercial', 'Custom'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="new-unit" className="block caption-3 text-[#4D4B46] mb-1.5">
                  Units
                </label>
                <select
                  id="new-unit"
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value as 'ft' | 'm')}
                  className="w-full px-3 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6"
                >
                  <option value="ft">Feet (ft)</option>
                  <option value="m">Meters (m)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 rounded-lg bg-[#EAE6DC] text-[#282A29] button-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 rounded-lg bg-[#9E4F38] text-[#FBF9F5] hover:bg-[#87412D] button-sm"
              >
                {creating ? 'Creating...' : 'Create project'}
              </button>
            </div>
          </form>
        </div>
      )}

      {renaming && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Rename project"
          className="fixed inset-0 z-50 bg-[#171817]/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setRenaming(null)}
        >
          <form
            onSubmit={handleRenameSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] p-6 flex flex-col gap-4"
          >
            <h2 className="heading-6 text-[#282A29]">Rename project</h2>
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              required
              autoFocus
              className="w-full px-3.5 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenaming(null)}
                className="px-4 py-2 rounded-lg bg-[#EAE6DC] text-[#282A29] button-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#282A29] text-[#FBF9F5] button-sm"
              >
                Save name
              </button>
            </div>
          </form>
        </div>
      )}

      {deleting && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delete project"
          className="fixed inset-0 z-50 bg-[#171817]/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDeleting(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] p-6 flex flex-col gap-4"
          >
            <h2 className="heading-6 text-[#282A29]">Delete project</h2>
            <p className="body-6 text-[#4D4B46]">
              Remove <span className="body-4 text-[#282A29]">{deleting.name}</span> and its floor plan levels from your workspace? This cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="px-4 py-2 rounded-lg bg-[#EAE6DC] text-[#282A29] button-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-4 py-2 rounded-lg bg-[#9B2F2F] text-[#FBF9F5] button-sm hover:bg-[#7E2424]"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
