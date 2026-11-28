import { X, Palette, ImagePlus, Trash2, Volume2, Smartphone, RotateCcw } from 'lucide-react';
import { sfx } from '../utils/sound';

export interface AppSettings {
  themeId: string;
  customBgImage: string | null;
  cardStyle: '3d' | 'glass';
  iconStyle: 'normal' | 'blur' | 'hidden';
  columns: 2 | 3;
  muted: boolean;
  haptics: boolean;
}

export const THEME_PRESETS = [
  { id: 'navy', name: 'Классика', from: '#172B47', to: '#112036', swatch: '#1E3A5F' },
  { id: 'neon', name: 'Неон', from: '#241042', to: '#0B0418', swatch: '#6D28D9' },
  { id: 'emerald', name: 'Изумруд', from: '#0E3F31', to: '#051B14', swatch: '#10B981' },
  { id: 'sunset', name: 'Закат', from: '#451229', to: '#18060F', swatch: '#E11D48' },
  { id: 'graphite', name: 'Графит', from: '#1F2937', to: '#0B0F17', swatch: '#4B5563' },
  { id: 'ocean', name: 'Океан', from: '#0B4A6E', to: '#052236', swatch: '#0EA5E9' },
];

export const DEFAULT_SETTINGS: AppSettings = {
  themeId: 'navy',
  customBgImage: null,
  cardStyle: '3d',
  iconStyle: 'normal',
  columns: 2,
  muted: false,
  haptics: true,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem('tma_app_settings');
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: AppSettings) {
  try {
    localStorage.setItem('tma_app_settings', JSON.stringify(s));
  } catch {
    // Ignore storage quota errors
  }
}

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onChange: (next: AppSettings) => void;
}

export function SettingsModal({ open, onClose, settings, onChange }: SettingsModalProps) {
  if (!open) return null;

  const update = (patch: Partial<AppSettings>) => {
    sfx.click();
    const next = { ...settings, ...patch };
    sfx.muted = next.muted;
    saveSettings(next);
    onChange(next);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        update({ customBgImage: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-3">
      <div className="w-full max-w-md max-h-[88dvh] overflow-y-auto no-scrollbar rounded-3xl bg-[#162944] border-2 border-[#27466E] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-sky-400" />
            <h2 className="text-lg font-black uppercase tracking-wide">Кастомизация</h2>
          </div>
          <button
            onClick={() => { sfx.click(); onClose(); }}
            className="w-9 h-9 rounded-full bg-[#1E3658] flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Background Theme Presets */}
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase text-slate-300">Цвет фона</div>
          <div className="grid grid-cols-3 gap-2">
            {THEME_PRESETS.map((t) => {
              const active = !settings.customBgImage && settings.themeId === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => update({ themeId: t.id, customBgImage: null })}
                  className={`p-2 rounded-2xl border-2 flex items-center gap-2 transition ${
                    active ? 'border-sky-400 bg-[#1F3A5F]' : 'border-white/10 bg-[#0F1E33]'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full border border-white/40 shrink-0"
                    style={{ background: `linear-gradient(135deg, ${t.from}, ${t.swatch})` }}
                  />
                  <span className="text-[11px] font-bold truncate">{t.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Background Photo */}
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase text-slate-300">Своё фото на фон</div>
          <div className="flex items-center gap-2">
            <label className="flex-1 py-2.5 px-3 rounded-2xl bg-[#1E3658] hover:bg-[#27466E] border border-sky-400/30 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition">
              <ImagePlus className="w-4 h-4 text-sky-300" />
              <span>{settings.customBgImage ? 'Заменить фото' : 'Выбрать фото / обои'}</span>
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
            {settings.customBgImage && (
              <button
                onClick={() => update({ customBgImage: null })}
                className="p-2.5 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300"
                title="Удалить своё фото"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Card Style & Grid Columns */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase text-slate-300">Стиль кнопок</div>
            <div className="grid grid-cols-2 gap-1 bg-[#0F1E33] p-1 rounded-xl">
              <button
                onClick={() => update({ cardStyle: '3d' })}
                className={`py-1.5 rounded-lg text-[11px] font-bold ${
                  settings.cardStyle === '3d' ? 'bg-sky-500 text-white' : 'text-slate-400'
                }`}
              >
                3D
              </button>
              <button
                onClick={() => update({ cardStyle: 'glass' })}
                className={`py-1.5 rounded-lg text-[11px] font-bold ${
                  settings.cardStyle === 'glass' ? 'bg-sky-500 text-white' : 'text-slate-400'
                }`}
              >
                Стекло
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase text-slate-300">Сетка игр</div>
            <div className="grid grid-cols-2 gap-1 bg-[#0F1E33] p-1 rounded-xl">
              <button
                onClick={() => update({ columns: 2 })}
                className={`py-1.5 rounded-lg text-[11px] font-bold ${
                  settings.columns === 2 ? 'bg-sky-500 text-white' : 'text-slate-400'
                }`}
              >
                2 в ряд
              </button>
              <button
                onClick={() => update({ columns: 3 })}
                className={`py-1.5 rounded-lg text-[11px] font-bold ${
                  settings.columns === 3 ? 'bg-sky-500 text-white' : 'text-slate-400'
                }`}
              >
                3 в ряд
              </button>
            </div>
          </div>
        </div>

        {/* Icon Style */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase text-slate-300">Иконки на плитках</div>
          <div className="grid grid-cols-3 gap-1 bg-[#0F1E33] p-1 rounded-xl">
            {([
              ['normal', 'Обычные'],
              ['blur', 'Блюр'],
              ['hidden', 'Убрать'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => update({ iconStyle: key })}
                className={`py-1.5 rounded-lg text-[11px] font-bold transition ${
                  settings.iconStyle === key ? 'bg-sky-500 text-white' : 'text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Sound & Haptics */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => update({ muted: !settings.muted })}
            className={`py-2.5 px-3 rounded-2xl border flex items-center justify-center gap-2 text-xs font-bold transition ${
              !settings.muted
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                : 'bg-[#0F1E33] border-white/10 text-slate-400'
            }`}
          >
            <Volume2 className="w-4 h-4" />
            Звук: {!settings.muted ? 'Вкл' : 'Выкл'}
          </button>

          <button
            onClick={() => update({ haptics: !settings.haptics })}
            className={`py-2.5 px-3 rounded-2xl border flex items-center justify-center gap-2 text-xs font-bold transition ${
              settings.haptics
                ? 'bg-sky-500/20 border-sky-400/40 text-sky-300'
                : 'bg-[#0F1E33] border-white/10 text-slate-400'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            Вибро: {settings.haptics ? 'Вкл' : 'Выкл'}
          </button>
        </div>

        <button
          onClick={() => update(DEFAULT_SETTINGS)}
          className="w-full py-2.5 rounded-xl bg-[#0F1E33] hover:bg-[#1A2F4D] text-slate-300 text-xs font-bold flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Сбросить настройки
        </button>
      </div>
    </div>
  );
}
