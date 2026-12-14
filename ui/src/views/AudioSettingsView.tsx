import {
  Check,
  Download,
  FolderOpen,
  Headphones,
  LogOut,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Type,
  UserCheck,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  type AppPreferences,
  type AudioQuality,
  type ReplayGainMode,
  type UiFontFamily,
  commands,
} from "@/bindings";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { UI_FONT_STACKS, usePlaybackStore } from "@/stores/playbackStore";
import { useUpdaterStore } from "@/stores/updaterStore";

type SettingsSectionId = "audio" | "appearance" | "playback" | "updates" | "account";

const SECTION_TABS: { id: SettingsSectionId; label: string; icon: typeof Headphones }[] = [
  { id: "audio", label: "Audio", icon: Headphones },
  { id: "appearance", label: "Apparence", icon: Type },
  { id: "playback", label: "Lecture", icon: SlidersHorizontal },
  { id: "updates", label: "Mises à jour", icon: Sparkles },
  { id: "account", label: "Compte", icon: UserCheck },
];

const QUALITY_OPTIONS: { value: AudioQuality; label: string }[] = [
  { value: "HiResLossless", label: "MAX — Hi-Res FLAC (24-bit / 192 kHz)" },
  { value: "Lossless", label: "HIGH — FLAC CD (16-bit / 44.1 kHz)" },
  { value: "High", label: "AAC 320 kbps" },
  { value: "Low", label: "LOW — AAC 96 kbps" },
];

const REPLAYGAIN_OPTIONS: { value: ReplayGainMode; label: string }[] = [
  { value: "Off", label: "Désactivé (Bit-Perfect pur)" },
  { value: "Track", label: "Par piste" },
  { value: "Album", label: "Par album" },
];

const UI_FONT_OPTIONS: {
  value: UiFontFamily;
  label: string;
  subtitle: string;
}[] = [
  {
    value: "Default",
    label: "Inter (Actuelle)",
    subtitle: "Police par défaut précise et équilibrée",
  },
  {
    value: "SeasonMix",
    label: "season-mix",
    subtitle: "Season Mix — caractère éditorial & audiophile",
  },
  {
    value: "DmSans",
    label: "DM Sans",
    subtitle: "Géométrique moderne à haute lisibilité",
  },
  {
    value: "PlusJakartaSans",
    label: "Plus Jakarta Sans",
    subtitle: "Contemporaine, fluide et chaleureuse",
  },
];

export function AudioSettingsView() {
  const preferences = usePlaybackStore((s) => s.preferences);
  const setPreferences = usePlaybackStore((s) => s.setPreferences);
  const devices = usePlaybackStore((s) => s.devices);
  const activeFormat = usePlaybackStore((s) => s.activeFormat);
  const authenticated = usePlaybackStore((s) => s.authenticated);
  const userId = usePlaybackStore((s) => s.userId);
  const countryCode = usePlaybackStore((s) => s.countryCode);
  const currentFont: UiFontFamily = preferences.ui_font ?? "Default";

  const updateInfo = useUpdaterStore((s) => s.info);
  const checkingUpdate = useUpdaterStore((s) => s.checking);
  const downloadingUpdate = useUpdaterStore((s) => s.downloading);
  const downloadPercent = useUpdaterStore((s) => s.downloadPercent);
  const updateError = useUpdaterStore((s) => s.error);
  const loadUpdateStatus = useUpdaterStore((s) => s.loadStatus);
  const checkForUpdates = useUpdaterStore((s) => s.checkForUpdates);
  const downloadUpdate = useUpdaterStore((s) => s.downloadUpdate);
  const applyAndRestart = useUpdaterStore((s) => s.applyAndRestart);
  const openUpdatePopup = useUpdaterStore((s) => s.openPopup);

  const [activeTab, setActiveTab] = useState<SettingsSectionId>("audio");

  useEffect(() => {
    void loadUpdateStatus();
  }, [loadUpdateStatus]);

  const scrollToSection = (id: SettingsSectionId) => {
    setActiveTab(id);
    const el = document.getElementById(`settings-section-${id}`);
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const patchPrefs = async (patch: Partial<AppPreferences>) => {
    const next: AppPreferences = { ...preferences, ...patch };
    setPreferences(next);
    const res = await commands.updatePreferences(next);
    if (res.status === "error") {
      toast.error(res.error);
    }
  };

  const handleRefreshDevices = async () => {
    const res = await commands.refreshDevices();
    if (res.status === "ok") {
      toast.success(`${res.data.length} périphérique(s) WASAPI détecté(s)`);
    } else {
      toast.error(res.error);
    }
  };

  const handleLogout = async () => {
    const res = await commands.logout();
    if (res.status === "ok") {
      toast.info("Déconnecté de TIDAL");
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[880px] space-y-5 pb-12 text-[#F4F4F6]">
      {/* Page Header + Segmented Section Switcher */}
      <header className="flex flex-col gap-4 border-b border-white/[0.07] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#848690]">
            Configuration
          </p>
          <h1 className="mt-1 text-[24px] font-semibold leading-[1.2] tracking-[-0.025em] text-[#F4F4F6]">
            Paramètres
          </h1>
          <p className="mt-1 text-[13px] leading-[1.45] text-[#9A9BA3]">
            Pipeline WASAPI Bit-Perfect, typographie, comportement bureau et mises à jour
          </p>
        </div>

        <nav
          aria-label="Sections des paramètres"
          className="inline-flex flex-wrap items-center gap-0.5 self-start rounded-[12px] border border-white/[0.07] bg-[#18181A] p-1 sm:self-auto"
        >
          {SECTION_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => scrollToSection(tab.id)}
                className={`relative inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-[12px] font-medium transition-colors duration-120 cursor-pointer ${
                  isActive ? "text-[#F4F4F6]" : "text-[#9A9BA3] hover:text-[#F4F4F6]"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="settings-section-pill"
                    transition={{ type: "spring", stiffness: 500, damping: 35 }}
                    className="absolute inset-0 rounded-[8px] border border-white/[0.08] bg-[#26272B]"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Section 1: Audio & Hardware Pipeline */}
      <section
        id="settings-section-audio"
        className="scroll-mt-4 rounded-[16px] border border-white/[0.07] bg-[#18181A] p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#26272B] text-[#F4F4F6]">
              <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#848690]">
                Pipeline matériel
              </p>
              <h2 className="text-[15px] font-semibold leading-[1.35] tracking-[-0.01em] text-[#F4F4F6]">
                Sortie DAC / WASAPI & Qualité
              </h2>
            </div>
          </div>

          {activeFormat ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                activeFormat.is_bit_perfect
                  ? "bg-[rgba(16,185,129,0.15)] text-[#6EE7B7]"
                  : "bg-[rgba(56,155,255,0.16)] text-[#7DD3FC]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  activeFormat.is_bit_perfect ? "bg-[#6EE7B7]" : "bg-[#7DD3FC]"
                }`}
              />
              {activeFormat.is_bit_perfect ? "Bit-Perfect Actif" : "WASAPI Actif"}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-white/[0.07] px-2.5 py-1 text-[11px] font-medium text-[#9A9BA3]">
              En veille
            </span>
          )}
        </div>

        {/* Live Telemetry Tray */}
        <div className="rounded-[12px] border border-white/[0.06] bg-[#1E1F22] p-3.5">
          {activeFormat ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MetricCell label="Codec" value={activeFormat.codec} />
              <MetricCell
                label="Source PCM"
                value={`${activeFormat.source_pcm.bits_per_sample}-bit / ${(activeFormat.source_pcm.sample_rate / 1000).toFixed(1)} kHz`}
              />
              <MetricCell
                label="Conteneur DAC"
                value={`${activeFormat.dac_container_bits}-bit (${activeFormat.dac_valid_bits}b)`}
              />
              <MetricCell
                label="Mode WASAPI"
                value={activeFormat.is_exclusive ? "Exclusif" : "Partagé"}
              />
            </div>
          ) : (
            <p className="text-[12.5px] text-[#9A9BA3]">
              Aucun flux actif. Lancez un titre pour inspecter la négociation matérielle WASAPI.
            </p>
          )}
        </div>

        {/* Select Controls Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="settings-output-device"
                className="text-[13px] font-medium text-[#F4F4F6]"
              >
                Périphérique de sortie
              </label>
              <button
                type="button"
                onClick={() => void handleRefreshDevices()}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-white/[0.08] bg-[#26272B] px-2.5 py-1 text-[11.5px] font-medium text-[#D4D4D8] transition-all duration-120 hover:border-white/[0.16] hover:bg-[#2E3036] hover:text-[#F4F4F6] active:scale-[0.98] cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" strokeWidth={1.75} />
                Actualiser
              </button>
            </div>
            <Select
              value={preferences.device_id ?? "__default__"}
              onValueChange={(val) =>
                void patchPrefs({ device_id: val === "__default__" ? null : val })
              }
            >
              <SelectTrigger
                id="settings-output-device"
                className="h-10 rounded-[10px] border-white/[0.10] bg-[#1E1F22] text-[13px] text-[#F4F4F6] hover:border-white/[0.18]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__default__">Périphérique Windows par défaut</SelectItem>
                {devices.map((dev) => (
                  <SelectItem key={dev.id} value={dev.id}>
                    {dev.name} {dev.is_default ? "(Défaut)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="settings-audio-quality"
              className="block text-[13px] font-medium text-[#F4F4F6] pt-0.5"
            >
              Qualité de streaming TIDAL
            </label>
            <Select
              value={preferences.audio_quality}
              onValueChange={(val) => void patchPrefs({ audio_quality: val as AudioQuality })}
            >
              <SelectTrigger
                id="settings-audio-quality"
                className="h-10 rounded-[10px] border-white/[0.10] bg-[#1E1F22] text-[13px] text-[#F4F4F6] hover:border-white/[0.18]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {QUALITY_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Hairline Toggle Rows */}
        <div className="divide-y divide-white/[0.06] rounded-[12px] border border-white/[0.07] bg-[#1E1F22]">
          <SettingRow
            title="Mode exclusif WASAPI"
            description="Accès matériel direct au DAC (contourne le mixeur Windows, horloge native)."
            checked={preferences.exclusive_mode}
            onCheckedChange={(checked) => void patchPrefs({ exclusive_mode: checked })}
          />
          <SettingRow
            title="Repli automatique en mode partagé"
            description="Bascule sans erreur en WASAPI Partagé si le DAC est occupé par une autre app."
            checked={preferences.fallback_to_shared}
            onCheckedChange={(checked) => void patchPrefs({ fallback_to_shared: checked })}
          />
          <SettingRow
            title="Verrouillage Bit-Perfect (Volume fixe 100 %)"
            description="Désactive toute atténuation logicielle pour garantir l'intégrité binaire."
            checked={preferences.bit_perfect_lock}
            onCheckedChange={(checked) => void patchPrefs({ bit_perfect_lock: checked })}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="settings-replaygain" className="block text-[13px] font-medium text-[#F4F4F6]">
            Normalisation ReplayGain
          </label>
          <Select
            value={preferences.replay_gain_mode}
            onValueChange={(val) => {
              const mode = val as ReplayGainMode;
              void patchPrefs({
                replay_gain_mode: mode,
                normalize_volume: mode !== "Off",
              });
            }}
          >
            <SelectTrigger
              id="settings-replaygain"
              className="h-10 rounded-[10px] border-white/[0.10] bg-[#1E1F22] text-[13px] text-[#F4F4F6] hover:border-white/[0.18]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REPLAYGAIN_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </section>

      {/* Section 2: Appearance & Typography */}
      <section
        id="settings-section-appearance"
        className="scroll-mt-4 rounded-[16px] border border-white/[0.07] bg-[#18181A] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#26272B] text-[#F4F4F6]">
              <Type className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#848690]">
                Interface
              </p>
              <h2 className="text-[15px] font-semibold leading-[1.35] tracking-[-0.01em] text-[#F4F4F6]">
                Apparence & Typographie
              </h2>
            </div>
          </div>

          <div className="w-52">
            <Select
              value={currentFont}
              onValueChange={(val) => void patchPrefs({ ui_font: val as UiFontFamily })}
            >
              <SelectTrigger
                aria-label="Police de l'application"
                className="h-9 rounded-[10px] border-white/[0.10] bg-[#1E1F22] text-[12.5px] text-[#F4F4F6]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {UI_FONT_OPTIONS.map((opt) => (
                  <SelectItem
                    key={opt.value}
                    value={opt.value}
                    style={{ fontFamily: UI_FONT_STACKS[opt.value] }}
                  >
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {UI_FONT_OPTIONS.map((opt) => {
            const isSelected = currentFont === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => void patchPrefs({ ui_font: opt.value })}
                style={{ fontFamily: UI_FONT_STACKS[opt.value] }}
                className={`group flex flex-col justify-between rounded-[12px] border p-3.5 text-left transition-all duration-120 active:scale-[0.985] cursor-pointer ${
                  isSelected
                    ? "border-[rgba(56,155,255,0.45)] bg-[#26272B]"
                    : "border-white/[0.07] bg-[#1E1F22] hover:border-white/[0.14] hover:bg-[#26272B]/70"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-semibold text-[#F4F4F6]">{opt.label}</span>
                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[rgba(56,155,255,0.16)] px-2 py-0.5 text-[11px] font-medium text-[#7DD3FC]">
                      <Check className="h-3 w-3" strokeWidth={2} />
                      Active
                    </span>
                  ) : (
                    <span className="text-[12px] text-[#848690] tabular-nums">Aa Bb 123</span>
                  )}
                </div>
                <p className="mt-1.5 text-[12px] leading-[1.4] text-[#9A9BA3]">{opt.subtitle}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Playback & Desktop Behavior */}
      <section
        id="settings-section-playback"
        className="scroll-mt-4 rounded-[16px] border border-white/[0.07] bg-[#18181A] p-5 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#26272B] text-[#F4F4F6]">
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#848690]">
              Expérience
            </p>
            <h2 className="text-[15px] font-semibold leading-[1.35] tracking-[-0.01em] text-[#F4F4F6]">
              Lecture & Comportement Bureau
            </h2>
          </div>
        </div>

        <div className="divide-y divide-white/[0.06] rounded-[12px] border border-white/[0.07] bg-[#1E1F22]">
          <SettingRow
            title="Enchaînement Gapless"
            description="Précharge et décode la piste suivante sans coupure entre deux morceaux."
            checked={preferences.gapless_playback ?? true}
            onCheckedChange={(checked) => void patchPrefs({ gapless_playback: checked })}
          />
          <SettingRow
            title="Radio automatique en fin de file"
            description="Poursuit l'écoute avec des titres similaires lorsque la file se termine."
            checked={preferences.autoplay_radio ?? true}
            onCheckedChange={(checked) => void patchPrefs({ autoplay_radio: checked })}
          />
          <SettingRow
            title="Réduire dans la zone de notification à la fermeture"
            description="Maintient la lecture active en arrière-plan depuis l'icône Windows Tray."
            checked={preferences.minimize_to_tray ?? false}
            onCheckedChange={(checked) => void patchPrefs({ minimize_to_tray: checked })}
          />
          <SettingRow
            title="Autoriser les contenus explicites (E)"
            description="Affiche et lit les pistes marquées explicites."
            checked={preferences.allow_explicit ?? true}
            onCheckedChange={(checked) => void patchPrefs({ allow_explicit: checked })}
          />
          <SettingRow
            title="Autoriser les contenus générés par IA"
            description="Filtre par défaut les pistes identifiées comme générées par IA."
            checked={preferences.allow_ai_content ?? false}
            onCheckedChange={(checked) => void patchPrefs({ allow_ai_content: checked })}
          />
        </div>
      </section>

      {/* Section 4: Automatic Updates (Velopack) */}
      <section
        id="settings-section-updates"
        className="scroll-mt-4 rounded-[16px] border border-white/[0.07] bg-[#18181A] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#26272B] text-[#7DD3FC]">
              <Sparkles className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#848690]">
                  Mises à jour
                </p>
                <span className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[11px] font-medium text-[#D4D4D8] tabular-nums">
                  v{updateInfo?.current_version ?? "0.2.7"}
                </span>
              </div>
              <h2 className="mt-0.5 text-[15px] font-semibold leading-[1.35] tracking-[-0.01em] text-[#F4F4F6]">
                Mises à jour automatiques
              </h2>
              <p className="text-[12.5px] text-[#9A9BA3]">
                {updateInfo?.is_installed
                  ? "Canal stable Velopack actif · vérification automatique au démarrage"
                  : "Mode portable / développement · installez via le Setup pour les mises à jour auto"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {updateInfo?.pending_restart && updateInfo.available_version ? (
              <button
                type="button"
                onClick={() => void applyAndRestart()}
                className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-[#F4F4F6] px-3.5 text-[13px] font-semibold text-[#141416] transition-all duration-120 hover:bg-white active:scale-[0.98] cursor-pointer tabular-nums"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                Redémarrer vers v{updateInfo.available_version}
              </button>
            ) : updateInfo?.update_available && updateInfo.available_version ? (
              <button
                type="button"
                disabled={downloadingUpdate}
                onClick={() => void downloadUpdate()}
                className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-[#F4F4F6] px-3.5 text-[13px] font-semibold text-[#141416] transition-all duration-120 hover:bg-white active:scale-[0.98] disabled:opacity-60 cursor-pointer tabular-nums"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                {downloadingUpdate
                  ? `Téléchargement ${downloadPercent} %`
                  : `Télécharger v${updateInfo.available_version}`}
              </button>
            ) : (
              <button
                type="button"
                disabled={checkingUpdate || downloadingUpdate}
                onClick={() => void checkForUpdates({ silent: false })}
                className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-white/[0.10] bg-[#26272B] px-3.5 text-[13px] font-medium text-[#F4F4F6] transition-all duration-120 hover:border-white/[0.18] hover:bg-[#2E3036] active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${checkingUpdate ? "animate-spin" : ""}`}
                  strokeWidth={1.75}
                />
                {checkingUpdate ? "Vérification…" : "Rechercher une mise à jour"}
              </button>
            )}
          </div>
        </div>

        {downloadingUpdate && (
          <div className="rounded-[12px] border border-white/[0.06] bg-[#1E1F22] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[12px] font-medium tabular-nums">
              <span className="text-[#9A9BA3]">
                {updateInfo?.is_delta
                  ? "Téléchargement de la mise à jour delta…"
                  : "Téléchargement de la mise à jour…"}
              </span>
              <span className="text-[#F4F4F6]">{downloadPercent} %</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#26272B]">
              <div
                className="h-full rounded-full transition-[width] duration-150"
                style={{
                  width: `${Math.max(4, downloadPercent)}%`,
                  backgroundColor: "#389BFF",
                  backgroundImage:
                    "repeating-linear-gradient(-45deg, rgba(255,255,255,0.18) 0px, rgba(255,255,255,0.18) 5px, transparent 5px, transparent 10px)",
                }}
              />
            </div>
          </div>
        )}

        {updateInfo?.update_available && updateInfo.available_version && !downloadingUpdate && (
          <div className="rounded-[12px] border border-[rgba(56,155,255,0.25)] bg-[#1E1F22] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-[rgba(56,155,255,0.16)] px-2.5 py-0.5 text-[11px] font-medium text-[#7DD3FC] tabular-nums">
                  {updateInfo.pending_restart
                    ? `v${updateInfo.available_version} prête`
                    : `v${updateInfo.available_version} disponible`}
                </span>
                {updateInfo.download_size_bytes ? (
                  <span className="text-[12px] text-[#848690] tabular-nums">
                    {updateInfo.is_delta ? "Delta · " : ""}
                    {(updateInfo.download_size_bytes / (1024 * 1024)).toFixed(1)} Mo
                  </span>
                ) : null}
              </div>

              <button
                type="button"
                onClick={openUpdatePopup}
                className="text-[12px] font-medium text-[#7DD3FC] hover:underline cursor-pointer"
              >
                Afficher les détails
              </button>
            </div>
            {updateInfo.release_notes && (
              <p className="text-[12.5px] leading-[1.45] text-[#9A9BA3] whitespace-pre-line">
                {updateInfo.release_notes}
              </p>
            )}
          </div>
        )}

        {updateError && (
          <p className="rounded-[10px] border border-red-500/20 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
            {updateError}
          </p>
        )}
      </section>

      {/* Section 5: Account & Local Data */}
      <section
        id="settings-section-account"
        className="scroll-mt-4 flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-white/[0.07] bg-[#18181A] p-5"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#26272B] text-[#F4F4F6]">
            <UserCheck className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-semibold leading-[1.35] tracking-[-0.01em] text-[#F4F4F6]">
                Compte & Données Locales
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  authenticated
                    ? "bg-[rgba(16,185,129,0.15)] text-[#6EE7B7]"
                    : "bg-white/[0.07] text-[#9A9BA3]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    authenticated ? "bg-[#6EE7B7]" : "bg-[#848690]"
                  }`}
                />
                {authenticated ? "Connecté" : "Hors ligne"}
              </span>
            </div>
            <p className="mt-0.5 text-[12.5px] text-[#9A9BA3] tabular-nums">
              {authenticated
                ? `Session TIDAL active · ID ${userId ?? "—"} · ${countryCode ?? "—"}`
                : "Aucune session TIDAL active"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void commands.openDataFolder()}
            className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-white/[0.10] bg-[#26272B] px-3.5 text-[13px] font-medium text-[#F4F4F6] transition-all duration-120 hover:border-white/[0.18] hover:bg-[#2E3036] active:scale-[0.98] cursor-pointer"
          >
            <FolderOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
            Dossier de données
          </button>
          {authenticated && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-red-500/25 bg-red-500/12 px-3.5 text-[13px] font-medium text-red-300 transition-all duration-120 hover:bg-red-500/20 active:scale-[0.98] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              Déconnexion
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

function MetricCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[10px] border border-white/[0.06] bg-[#26272B]/65 px-3 py-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#848690]">{label}</p>
      <p className="mt-1 text-[13.5px] font-semibold text-[#F4F4F6] tabular-nums">{value}</p>
    </div>
  );
}

interface SettingRowProps {
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

function SettingRow({ title, description, checked, onCheckedChange }: SettingRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors duration-120 hover:bg-white/[0.025]">
      <div className="space-y-0.5">
        <p className="text-[13.5px] font-medium text-[#F4F4F6]">{title}</p>
        <p className="text-[12.5px] leading-[1.4] text-[#9A9BA3]">{description}</p>
      </div>
      <Switch aria-label={title} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
