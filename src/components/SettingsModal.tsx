import { X, Palette, ImagePlus, Trash2, Volume2, Smartphone, RotateCcw } from 'lucide-react';
import { sfx } from '../utils/sound';

export interface AppSettings {
  themeId: string;
  accentId: string;
  customBgImage: string | null;
  cardStyle: '3d' | 'glass' | 'transparent';
  columns: 2 | 3;
  muted: boolean;
  haptics: boolean;
}

export const ACCENT_PRESETS = [
  { id: 'sky', name: 'Голубой', color: '#229ED9', dark: '#136B94', secondary: '#1C7680', secondaryDark: '#104A50' },
  { id: 'purple', name: 'Неон', color: '#8B5CF6', dark: '#5B21B6', secondary: '#6D28D9', secondaryDark: '#4C1D95' },
  { id: 'emerald', name: 'Изумруд', color: '#10B981', dark: '#047857', secondary: '#0D9488', secondaryDark: '#115E59' },
  { id: 'rose', name: 'Красный', color: '#EF4444', dark: '#B91C1C', secondary: '#E11D48', secondaryDark: '#9F1239' },
  { id: 'amber', name: 'Золотой', color: '#F59E0B', dark: '#B45309', secondary: '#D97706', secondaryDark: '#92400E' },
  { id: 'pink', name: 'Розовый', color: '#EC4899', dark: '#9D174D', secondary: '#DB2777', secondaryDark: '#831843' },
];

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
  accentId: 'sky',
  customBgImage: null,
  cardStyle: '3d',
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

  const activeAccent = ACCENT_PRESETS.find((a) => a.id === settings.accentId) ?? ACCENT_PRESETS[0];
  const activeTheme = THEME_PRESETS.find((t) => t.id === settings.themeId) ?? THEME_PRESETS[0];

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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-3">
      <div
        className="w-full max-w-md max-h-[88dvh] overflow-y-auto no-scrollbar rounded-3xl backdrop-blur-xl border-2 p-5 shadow-2xl space-y-4 transition-colors"
        style={{
          background: `linear-gradient(160deg, ${activeTheme.from}E6, ${activeTheme.to}F0)`,
          borderColor: `${activeAccent.color}55`,
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5" style={{ color: activeAccent.color }} />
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
                  className="p-2 rounded-2xl border-2 flex items-center gap-2 transition"
                  style={
                    active
                      ? { borderColor: activeAccent.color, backgroundColor: `${activeAccent.color}25` }
                      : { borderColor: 'rgba(255,255,255,0.1)', backgroundColor: 'rgba(0,0,0,0.28)' }
                  }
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

        {/* Button / Accent Color Presets */}
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase text-slate-300">Цвет кнопок</div>
          <div className="grid grid-cols-6 gap-2">
            {ACCENT_PRESETS.map((a) => {
              const active = settings.accentId === a.id;
              return (
                <button
                  key={a.id}
                  onClick={() => update({ accentId: a.id })}
                  title={a.name}
                  className={`h-9 rounded-xl border-2 transition ${
                    active ? 'border-white scale-110 shadow-lg' : 'border-white/20 opacity-80'
                  }`}
                  style={{ backgroundColor: a.color }}
                />
              );
            })}
          </div>
        </div>

        {/* Custom Background Photo */}
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase text-slate-300">Своё фото на фон</div>
          <div className="flex items-center gap-2">
            <label
              className="flex-1 py-2.5 px-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition hover:opacity-90"
              style={{
                backgroundColor: `${activeAccent.color}25`,
                borderColor: `${activeAccent.color}55`,
              }}
            >
              <ImagePlus className="w-4 h-4" style={{ color: activeAccent.color }} />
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

        {/* Card Background Style & Grid Columns */}
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase text-slate-300">Фон плиток (карточек)</div>
            <div className="grid grid-cols-3 gap-1 bg-[#0F1E33] p-1 rounded-xl">
              {([
                ['3d', 'Цветной'],
                ['glass', 'Блюр'],
                ['transparent', 'Убрать'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => update({ cardStyle: key })}
                  className={`py-1.5 rounded-lg text-[11px] font-bold transition ${
                    settings.cardStyle === key ? 'text-white' : 'text-slate-400'
                  }`}
                  style={settings.cardStyle === key ? { backgroundColor: activeAccent.color } : undefined}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase text-slate-300">Сетка игр</div>
            <div className="grid grid-cols-2 gap-1 bg-[#0F1E33] p-1 rounded-xl">
              <button
                onClick={() => update({ columns: 2 })}
                className={`py-1.5 rounded-lg text-[11px] font-bold ${
                  settings.columns === 2 ? 'text-white' : 'text-slate-400'
                }`}
                style={settings.columns === 2 ? { backgroundColor: activeAccent.color } : undefined}
              >
                2 в ряд
              </button>
              <button
                onClick={() => update({ columns: 3 })}
                className={`py-1.5 rounded-lg text-[11px] font-bold ${
                  settings.columns === 3 ? 'text-white' : 'text-slate-400'
                }`}
                style={settings.columns === 3 ? { backgroundColor: activeAccent.color } : undefined}
              >
                3 в ряд
              </button>
            </div>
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
            className="py-2.5 px-3 rounded-2xl border flex items-center justify-center gap-2 text-xs font-bold transition"
            style={
              settings.haptics
                ? {
                    backgroundColor: `${activeAccent.color}25`,
                    borderColor: `${activeAccent.color}66`,
                    color: '#FFFFFF',
                  }
                : {
                    backgroundColor: 'rgba(0,0,0,0.28)',
                    borderColor: 'rgba(255,255,255,0.1)',
                    color: '#94A3B8',
                  }
            }
          >
            <Smartphone className="w-4 h-4" style={{ color: settings.haptics ? activeAccent.color : undefined }} />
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
