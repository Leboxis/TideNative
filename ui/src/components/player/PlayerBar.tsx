import {
  Heart,
  ListMusic,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { toast } from "sonner";
import { commands } from "@/bindings";
import { DolbyAudioLogo } from "@/components/media/DolbyAudioLogo";
import { MatrixOrbCanvas } from "@/components/player/MatrixOrbCanvas";
import { PlayerBarVisualizer } from "@/components/player/PlayerBarVisualizer";
import { Scrubber } from "@/components/player/Scrubber";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { ActionTooltip } from "@/components/ui/tooltip";
import { coverUrl } from "@/lib/covers";
import { hasDolbyAudio, qualityTierFromApi } from "@/lib/utils";
import { useLibraryStore } from "@/stores/libraryStore";
import { usePlaybackStore } from "@/stores/playbackStore";
import { useUiStore } from "@/stores/uiStore";

export function PlayerBar() {
  const currentTrack = usePlaybackStore((s) => s.currentTrack);
  const currentPalette = usePlaybackStore((s) => s.currentPalette);
  const playbackState = usePlaybackStore((s) => s.playbackState);
  const durationMs = usePlaybackStore((s) => s.durationMs);
  const preferences = usePlaybackStore((s) => s.preferences);
  const favoriteIds = useLibraryStore((s) => s.favoriteIds);
  const toggleFavoriteLocal = useLibraryStore((s) => s.toggleFavoriteTrackLocal);
  const navigate = useUiStore((s) => s.navigate);
  const setNowPlayingOpen = useUiStore((s) => s.setNowPlayingOpen);
  const queueOpen = useUiStore((s) => s.queueOpen);
  const setQueueOpen = useUiStore((s) => s.setQueueOpen);
  const setCompactMode = useUiStore((s) => s.setCompactMode);

  const isPlaying = playbackState === "Playing";
  const isBuffering = playbackState === "Buffering";
  const isFav = currentTrack ? favoriteIds.has(currentTrack.id) : false;
  const thumb = coverUrl(currentTrack?.cover_id, 160);
  const tier = qualityTierFromApi(currentTrack?.audio_quality);

  const handleToggleFavorite = async () => {
    if (!currentTrack) return;
    const res = await commands.toggleFavoriteTrack(currentTrack);
    if (res.status === "ok") {
      toggleFavoriteLocal(currentTrack, res.data);
      toast.success(res.data ? "Ajouté aux favoris" : "Retiré des favoris");
    } else {
      toast.error(res.error);
    }
  };

  return (
    <footer className="relative z-30 px-4 pb-3 pt-1">
      <div className="glass-surface mx-auto flex h-[82px] max-w-[1440px] items-center justify-between gap-4 rounded-2xl px-4">
        {/* Left: Cover + Track Info + Favorite */}
        <div className="flex min-w-0 w-[30%] items-center gap-3">
          <ActionTooltip label="En cours de lecture" shortcut="N">
            <button
              type="button"
              aria-label="Ouvrir En cours de lecture"
              onClick={() => currentTrack && setNowPlayingOpen(true)}
              className="group relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#111116] cursor-pointer"
            >
            {thumb ? (
              <img src={thumb} alt={currentTrack?.title ?? ""} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <MatrixOrbCanvas active={isPlaying} accentColor={currentPalette.accent} size={32} />
              </div>
            )}
            {currentTrack && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                <Maximize2 className="h-4 w-4 text-white" />
              </span>
            )}
            </button>
          </ActionTooltip>

          {currentTrack ? (
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNowPlayingOpen(true)}
                  className="truncate text-sm font-semibold text-white hover:underline cursor-pointer"
                >
                  {currentTrack.title}
                </button>
                {hasDolbyAudio(currentTrack) && <DolbyAudioLogo />}
                <Badge variant={tier === "MAX" ? "max" : tier === "HIGH" ? "high" : "low"}>
                  {tier}
                </Badge>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-white/65">
                <button
                  type="button"
                  onClick={() =>
                    currentTrack.artist_id &&
                    navigate({ name: "artist", artistId: currentTrack.artist_id })
                  }
                  className="truncate hover:text-white cursor-pointer"
                >
                  {currentTrack.artist_name}
                </button>
                {currentTrack.album_title && (
                  <>
                    <span className="text-white/55">•</span>
                    <button
                      type="button"
                      onClick={() =>
                        currentTrack.album_id &&
                        navigate({ name: "album", albumId: currentTrack.album_id })
                      }
                      className="truncate hover:text-white cursor-pointer"
                    >
                      {currentTrack.album_title}
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-white/75">Prêt pour l&apos;écoute</p>
              <p className="text-xs text-white/55">WASAPI Bit-Perfect Hi-Res</p>
            </div>
          )}

          {currentTrack && (
            <ActionTooltip label={isFav ? "Retirer des favoris" : "Ajouter aux favoris"}>
              <button
                type="button"
                aria-label={isFav ? "Retirer des favoris" : "Ajouter aux favoris"}
                aria-pressed={isFav}
                onClick={handleToggleFavorite}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                  isFav ? "text-[#FF2D55]" : "text-white/60 hover:text-white"
                }`}
              >
                <Heart className="h-4 w-4" fill={isFav ? "currentColor" : "none"} />
              </button>
            </ActionTooltip>
          )}
        </div>

        {/* Center: Transport + Zero-Re-render Scrubber */}
        <div className="flex flex-1 max-w-[540px] flex-col items-center gap-1.5">
          <div className="flex items-center gap-3">
            <ActionTooltip label={preferences.shuffle_enabled ? "Aléatoire : activé" : "Aléatoire : désactivé"}>
              <button
                type="button"
                aria-label="Aléatoire"
                aria-pressed={preferences.shuffle_enabled}
                onClick={() => void commands.setShuffle(!preferences.shuffle_enabled)}
                className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${
                  preferences.shuffle_enabled
                    ? "text-[#33F3FF] bg-[#33F3FF]/10"
                    : "text-white/60 hover:text-white"
                }`}
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>
            </ActionTooltip>

            <ActionTooltip label="Piste précédente" shortcut="Ctrl+←">
              <button
                type="button"
                aria-label="Piste précédente"
                onClick={() => void commands.prevTrack()}
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <SkipBack className="h-4 w-4 fill-current" />
              </button>
            </ActionTooltip>

            <ActionTooltip label={isPlaying ? "Pause" : "Lecture"} shortcut="Espace">
              <button
                type="button"
                aria-label={isPlaying ? "Pause" : "Lecture"}
                onClick={() => void commands.togglePlayPause()}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#050507] hover:bg-[#e8e8ec] active:scale-95 transition-transform duration-150 cursor-pointer"
              >
                {isBuffering ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#050507]/30 border-t-[#050507]" />
                ) : isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 fill-current translate-x-[1px]" />
                )}
              </button>
            </ActionTooltip>

            <ActionTooltip label="Piste suivante" shortcut="Ctrl+→">
              <button
                type="button"
                aria-label="Piste suivante"
                onClick={() => void commands.nextTrack()}
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <SkipForward className="h-4 w-4 fill-current" />
              </button>
            </ActionTooltip>

            {(() => {
              const repeatMode = preferences.repeat_mode ?? "Off";
              const repeatTitle =
                repeatMode === "One"
                  ? "Répétition : titre en boucle"
                  : repeatMode === "All"
                    ? "Répétition : toute la file"
                    : "Répétition : désactivée";
              return (
                <ActionTooltip label={repeatTitle}>
                  <button
                    type="button"
                    aria-label="Répétition"
                    aria-pressed={repeatMode !== "Off"}
                    data-repeat-mode={repeatMode}
                    onClick={() => void commands.cycleRepeat()}
                    className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${
                      repeatMode !== "Off"
                        ? "text-[#33F3FF] bg-[#33F3FF]/10"
                        : "text-white/60 hover:text-white"
                    }`}
                  >
                    {repeatMode === "One" ? (
                      <Repeat1 className="h-3.5 w-3.5" />
                    ) : (
                      <Repeat className="h-3.5 w-3.5" />
                    )}
                  </button>
                </ActionTooltip>
              );
            })()}
          </div>

          <Scrubber
            durationMs={durationMs}
            accentColor={currentPalette.accent}
            onSeek={(ms) => void commands.seekMs(ms)}
            compact
          />
        </div>

        {/* Right: Bar visualizer + Volume + Queue */}
        <div className="flex w-[30%] items-center justify-end gap-2">
          <PlayerBarVisualizer
            active={isPlaying}
            accentColor={currentPalette.accent}
            className="hidden xl:flex"
          />

          <div className="flex items-center gap-2 w-24 xl:w-28 shrink-0">
            <ActionTooltip
              label={
                preferences.bit_perfect_lock
                  ? "Verrou Bit-Perfect 0 dB"
                  : preferences.volume <= 0.005
                    ? "Rétablir le son"
                    : "Muet"
              }
              shortcut={preferences.bit_perfect_lock ? undefined : "M"}
            >
              <button
                type="button"
                aria-label={preferences.volume <= 0.005 ? "Rétablir le son" : "Muet"}
                onClick={() => void commands.toggleMute()}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white/65 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                {preferences.bit_perfect_lock ? (
                  <Lock className="h-3.5 w-3.5 text-[#30D158]" />
                ) : preferences.volume <= 0.005 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
            </ActionTooltip>
            <Slider
              aria-label="Volume"
              min={0}
              max={100}
              step={1}
              value={[Math.round((preferences.bit_perfect_lock ? 1 : preferences.volume) * 100)]}
              disabled={preferences.bit_perfect_lock}
              onValueChange={([v]) => void commands.setVolume(v / 100)}
            />
          </div>

          <ActionTooltip label="File d'attente" shortcut="Q">
            <button
              type="button"
              aria-label="File d'attente"
              aria-pressed={queueOpen}
              onClick={() => setQueueOpen(!queueOpen)}
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                queueOpen
                  ? "bg-[#33F3FF]/15 text-[#33F3FF]"
                  : "text-white/65 hover:bg-white/10 hover:text-white"
              }`}
            >
              <ListMusic className="h-4 w-4" />
            </button>
          </ActionTooltip>

          <ActionTooltip label="Mode compact" shortcut="C">
            <button
              type="button"
              aria-label="Mode compact"
              onClick={() => setCompactMode(true)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/65 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <Minimize2 className="h-4 w-4" />
            </button>
          </ActionTooltip>
        </div>
      </div>
    </footer>
  );
}
