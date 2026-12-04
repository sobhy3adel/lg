import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FolderOpen,
  HardDrive,
  MessageCircle,
  Save,
  Upload,
  X,
} from 'lucide-react';
import { ClassRoom, Language, Student } from '../types/league';
import { PPT_LOGO_URL, getStrings } from '../utils/i18n';

interface ModalShellProps {
  title: string;
  closeAria: string;
  onClose: () => void;
  children: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({ title, closeAria, onClose, children }) => (
  <div
    role="dialog"
    aria-modal="true"
    className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
    onClick={onClose}
  >
    <div
      className="w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-[var(--border-hairline)]">
        <h2 className="font-display text-xl font-black text-[var(--text-primary)]">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={closeAria}
          className="w-9 h-9 rounded-lg hover:bg-[var(--bg-elevated)] inline-flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      {children}
    </div>
  </div>
);

interface CreateClassModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string, studentNames: string[], password: string | null) => void;
  lang: Language;
}

export const CreateClassModal: React.FC<CreateClassModalProps> = ({
  isOpen,
  onClose,
  onCreate,
  lang,
}) => {
  const s = getStrings(lang);
  const [name, setName] = useState('');
  const [bulkNames, setBulkNames] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName('');
      setBulkNames('');
      setPassword('');
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const parsedNames = bulkNames
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(s.modals.errClassName);
      return;
    }
    if (parsedNames.length === 0) {
      setError(s.modals.errOneStudent);
      return;
    }
    onCreate(name.trim(), parsedNames.slice(0, 60), password.trim() || null);
    onClose();
  };

  return (
    <ModalShell title={s.modals.createClassTitle} closeAria={s.modals.closeAria} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="new-class-name"
            className="block text-sm font-bold text-[var(--text-primary)] mb-1.5"
          >
            {s.modals.classNameLabel}
          </label>
          <input
            id="new-class-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={s.modals.classNamePlaceholder}
            className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="new-class-students"
              className="text-sm font-bold text-[var(--text-primary)]"
            >
              {s.modals.studentsListLabel}
            </label>
            <span className="text-xs text-[var(--text-muted)] font-mono-nums">
              {s.modals.studentCountSuffix(parsedNames.length)}
            </span>
          </div>
          <textarea
            id="new-class-students"
            rows={6}
            value={bulkNames}
            onChange={(e) => setBulkNames(e.target.value)}
            placeholder={s.modals.studentsPlaceholder}
            className="w-full p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)] leading-relaxed"
          />
        </div>

        <div>
          <label
            htmlFor="new-class-password"
            className="block text-sm font-bold text-[var(--text-primary)] mb-1.5"
          >
            {s.modals.passwordOptionalLabel}
          </label>
          <input
            id="new-class-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={s.modals.passwordPlaceholder}
            className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)]"
          />
        </div>

        {error && <p className="text-xs font-bold text-[var(--epl-crimson)]">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-4 rounded-xl border border-[var(--border-hairline)] text-sm font-bold text-[var(--text-secondary)] cursor-pointer"
          >
            {s.modals.cancel}
          </button>
          <button
            type="submit"
            className="h-11 px-6 rounded-xl bg-[var(--epl-emerald)] text-[#14061f] text-sm font-bold cursor-pointer"
          >
            {s.modals.createClassSubmit}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

interface AddStudentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (names: string[]) => void;
  lang: Language;
}

export const AddStudentsModal: React.FC<AddStudentsModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  lang,
}) => {
  const s = getStrings(lang);
  const [text, setText] = useState('');

  useEffect(() => {
    if (isOpen) setText('');
  }, [isOpen]);

  if (!isOpen) return null;

  const parsed = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsed.length === 0) return;
    onAdd(parsed);
    onClose();
  };

  return (
    <ModalShell title={s.modals.addStudentsTitle} closeAria={s.modals.closeAria} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="add-students-input"
              className="text-sm font-bold text-[var(--text-primary)]"
            >
              {s.modals.addStudentsHint}
            </label>
            <span className="text-xs text-[var(--text-muted)] font-mono-nums">
              {parsed.length}
            </span>
          </div>
          <textarea
            id="add-students-input"
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={s.modals.addStudentsPlaceholder}
            className="w-full p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)]"
          />
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-4 rounded-xl border border-[var(--border-hairline)] text-sm font-bold text-[var(--text-secondary)] cursor-pointer"
          >
            {s.modals.cancel}
          </button>
          <button
            type="submit"
            disabled={parsed.length === 0}
            className="h-11 px-6 rounded-xl bg-[var(--epl-emerald)] text-[#14061f] text-sm font-bold cursor-pointer disabled:opacity-40"
          >
            {s.modals.addSubmit(parsed.length)}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

interface EditStudentModalProps {
  student: Student | null;
  onClose: () => void;
  onSave: (studentId: string, newName: string) => void;
  lang: Language;
}

export const EditStudentModal: React.FC<EditStudentModalProps> = ({
  student,
  onClose,
  onSave,
  lang,
}) => {
  const s = getStrings(lang);
  const [name, setName] = useState('');

  useEffect(() => {
    if (student) setName(student.name);
  }, [student]);

  if (!student) return null;

  return (
    <ModalShell title={s.modals.editStudentTitle} closeAria={s.modals.closeAria} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          onSave(student.id, name.trim());
          onClose();
        }}
        className="space-y-4"
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)]"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-4 rounded-xl border border-[var(--border-hairline)] text-sm font-bold text-[var(--text-secondary)] cursor-pointer"
          >
            {s.modals.cancel}
          </button>
          <button
            type="submit"
            className="h-11 px-6 rounded-xl bg-[var(--epl-emerald)] text-[#14061f] text-sm font-bold cursor-pointer"
          >
            {s.modals.save}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

interface EditClassModalProps {
  classroom: ClassRoom | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (newName: string, newPassword?: string) => void;
  lang: Language;
}

export const EditClassModal: React.FC<EditClassModalProps> = ({
  classroom,
  isOpen,
  onClose,
  onSave,
  lang,
}) => {
  const s = getStrings(lang);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (isOpen && classroom) {
      setName(classroom.name);
      setPassword('');
    }
  }, [isOpen, classroom]);

  if (!isOpen || !classroom) return null;

  return (
    <ModalShell title={s.modals.editClassTitle} closeAria={s.modals.closeAria} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          onSave(name.trim(), password.trim() || undefined);
          onClose();
        }}
        className="space-y-4"
      >
        <div>
          <label className="block text-sm font-bold text-[var(--text-primary)] mb-1.5">
            {s.modals.classNameLabel}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-[var(--text-primary)] mb-1.5">
            {s.modals.changePasswordLabel}
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={s.modals.keepPasswordPlaceholder}
            className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)]"
          />
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-4 rounded-xl border border-[var(--border-hairline)] text-sm font-bold text-[var(--text-secondary)] cursor-pointer"
          >
            {s.modals.cancel}
          </button>
          <button
            type="submit"
            className="h-11 px-6 rounded-xl bg-[var(--epl-emerald)] text-[#14061f] text-sm font-bold cursor-pointer"
          >
            {s.modals.saveChanges}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

interface PasswordPromptModalProps {
  classroom: ClassRoom | null;
  onClose: () => void;
  onUnlock: (classId: string) => void;
  lang: Language;
}

export const PasswordPromptModal: React.FC<PasswordPromptModalProps> = ({
  classroom,
  onClose,
  onUnlock,
  lang,
}) => {
  const s = getStrings(lang);
  const [input, setInput] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    setInput('');
    setErr('');
  }, [classroom?.id]);

  if (!classroom) return null;

  return (
    <ModalShell
      title={s.modals.unlockClassTitle(classroom.name)}
      closeAria={s.modals.closeAria}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (classroom.password && input !== classroom.password) {
            setErr(s.modals.wrongPassword);
            return;
          }
          onUnlock(classroom.id);
          onClose();
        }}
        className="space-y-4"
      >
        <div>
          <label className="block text-sm font-bold text-[var(--text-primary)] mb-1.5">
            {s.modals.enterPasswordLabel}
          </label>
          <input
            type="password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            autoFocus
            className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)]"
          />
        </div>
        {err && <p className="text-xs font-bold text-[var(--epl-crimson)]">{err}</p>}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-4 rounded-xl border border-[var(--border-hairline)] text-sm font-bold text-[var(--text-secondary)] cursor-pointer"
          >
            {s.modals.cancel}
          </button>
          <button
            type="submit"
            className="h-11 px-6 rounded-xl bg-[var(--epl-emerald)] text-[#14061f] text-sm font-bold cursor-pointer"
          >
            {s.modals.unlockButton}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  pptLogoSrc?: string;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose, lang, pptLogoSrc }) => {
  const s = getStrings(lang);
  if (!isOpen) return null;
  return (
    <ModalShell title={s.modals.helpTitle} closeAria={s.modals.closeAria} onClose={onClose}>
      <div className="space-y-4 text-sm text-[var(--text-secondary)] leading-relaxed">
        {s.modals.helpSections.map((sec) => (
          <div key={sec.title}>
            <h3 className="font-display font-bold text-base text-[var(--text-primary)] mb-1">
              {sec.title}
            </h3>
            <p>{sec.body}</p>
          </div>
        ))}

        <div className="pt-4 mt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src={pptLogoSrc || PPT_LOGO_URL}
              alt={s.footer.producedBy}
              referrerPolicy="no-referrer"
              className="h-7 w-auto max-w-[80px] object-contain logo-adaptive shrink-0"
            />
            <span className="font-display font-bold text-[var(--text-primary)]">
              {s.footer.producedBy}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="https://www.facebook.com/pptco/"
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3.5 rounded-lg bg-[#1877f2] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{s.footer.facebookLabel}</span>
            </a>
            <a
              href="https://wa.me/201021322693"
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3.5 rounded-lg bg-[#25D366] text-[#072613] text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{s.footer.whatsappLabel}:</span>
              <span dir="ltr" className="font-mono-nums font-black">
                01021322693
              </span>
            </a>
          </div>
        </div>
      </div>
    </ModalShell>
  );
};

interface BackupCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  mode: 'same-folder' | 'handle' | 'needs-permission' | 'browser-only';
  backupFilename: string;
  lastSavedAt: number | null;
  isOfflineBundle: boolean;
  canPickDirectory: boolean;
  onDownloadLauncher: () => void;
  onPickFolderOrFile: () => void;
  onResumePermission: () => void;
  onSaveNow: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
}

export const BackupCenterModal: React.FC<BackupCenterModalProps> = ({
  isOpen,
  onClose,
  lang,
  mode,
  backupFilename,
  lastSavedAt,
  isOfflineBundle,
  canPickDirectory,
  onDownloadLauncher,
  onPickFolderOrFile,
  onResumePermission,
  onSaveNow,
  onExportJson,
  onImportJson,
}) => {
  const s = getStrings(lang);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  if (!isOpen) return null;

  const isLinked = mode === 'same-folder' || mode === 'handle';
  const statusLabel =
    mode === 'same-folder'
      ? s.backupCenter.statusSameFolder
      : mode === 'handle'
      ? s.backupCenter.statusHandle
      : mode === 'needs-permission'
      ? s.backupCenter.statusNeedsPermission
      : s.backupCenter.statusBrowserOnly;

  const formattedLastSave = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : s.backupCenter.notSyncedYet;

  return (
    <ModalShell title={s.backupCenter.title} closeAria={s.modals.closeAria} onClose={onClose}>
      <div className="space-y-4">
        <div
          className={`rounded-xl px-4 py-3 border flex items-start gap-2.5 text-sm font-bold ${
            isLinked
              ? 'bg-[var(--epl-emerald)]/12 border-[var(--epl-emerald)]/45 text-[var(--epl-emerald)]'
              : mode === 'needs-permission'
              ? 'bg-amber-400/12 border-amber-400/45 text-amber-400'
              : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-primary)]'
          }`}
        >
          {isLinked ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          ) : (
            <HardDrive className="w-5 h-5 shrink-0 mt-0.5 text-[var(--epl-emerald)]" />
          )}
          <div className="space-y-1">
            <div>{statusLabel}</div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">
              {isLinked ? s.backupCenter.sameFolderDesc : s.backupCenter.browserOnlyDesc}
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-[var(--text-muted)]">{s.backupCenter.fileLabel}</span>
            <span dir="ltr" className="font-mono-nums font-black text-[var(--text-primary)]">
              {backupFilename}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-[var(--text-muted)]">
              {s.backupCenter.lastSyncLabel}
            </span>
            <span dir="ltr" className="font-mono-nums font-bold text-[var(--epl-emerald)]">
              {formattedLastSave}
            </span>
          </div>
        </div>

        {!isLinked && isOfflineBundle && (
          <div className="rounded-xl bg-[var(--bg-elevated)]/65 border border-[var(--border-hairline)] p-3.5 space-y-2 text-xs text-[var(--text-secondary)]">
            <div className="font-black text-[var(--text-primary)]">
              {s.backupCenter.stepsTitle}
            </div>
            <ol className="list-decimal list-inside space-y-1 font-semibold leading-relaxed">
              <li>{s.backupCenter.step1}</li>
              <li>{s.backupCenter.step2}</li>
            </ol>
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          {mode === 'needs-permission' && (
            <button
              type="button"
              onClick={onResumePermission}
              className="w-full h-11 px-4 rounded-xl bg-[var(--epl-emerald)] text-[#14061f] font-display font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <FolderOpen className="w-4 h-4" />
              <span>{s.backupCenter.resumePermissionBtn}</span>
            </button>
          )}

          {isLinked && (
            <button
              type="button"
              onClick={onSaveNow}
              className="w-full h-11 px-4 rounded-xl bg-[var(--epl-emerald)] text-[#14061f] font-display font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{s.backupCenter.saveNowBtn}</span>
            </button>
          )}

          {isOfflineBundle && mode !== 'same-folder' && (
            <button
              type="button"
              onClick={onDownloadLauncher}
              className="w-full h-11 px-4 rounded-xl bg-[var(--epl-emerald)] text-[#14061f] font-display font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{s.backupCenter.downloadLauncherBtn}</span>
            </button>
          )}

          {canPickDirectory && mode !== 'same-folder' && (
            <button
              type="button"
              onClick={onPickFolderOrFile}
              className="w-full h-11 px-4 rounded-xl border border-[var(--epl-emerald)]/50 bg-[var(--epl-emerald)]/10 text-[var(--epl-emerald)] font-display font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <FolderOpen className="w-4 h-4" />
              <span>{s.backupCenter.pickFolderBtn}</span>
            </button>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onExportJson}
              className="h-10 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[var(--epl-emerald)]" />
              <span>{s.backupCenter.exportJsonBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-10 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[var(--epl-emerald)]" />
              <span>{s.backupCenter.importJsonBtn}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportJson(file);
                  e.target.value = '';
                  onClose();
                }
              }}
            />
          </div>
        </div>
      </div>
    </ModalShell>
  );
};

