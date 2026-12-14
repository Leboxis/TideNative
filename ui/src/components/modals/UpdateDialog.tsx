import { ArrowRight, CheckCircle2, Download, RotateCcw, Sparkles, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useUpdaterStore } from "@/stores/updaterStore";

export function UpdateDialog() {
  const info = useUpdaterStore((s) => s.info);
  const popupOpen = useUpdaterStore((s) => s.popupOpen);
  const downloading = useUpdaterStore((s) => s.downloading);
  const downloadPercent = useUpdaterStore((s) => s.downloadPercent);
  const error = useUpdaterStore((s) => s.error);
  const downloadUpdate = useUpdaterStore((s) => s.downloadUpdate);
  const applyAndRestart = useUpdaterStore((s) => s.applyAndRestart);
  const dismissPopup = useUpdaterStore((s) => s.dismissPopup);

  const visible = Boolean(
    popupOpen &&
      info?.available_version &&
      (info.update_available || info.pending_restart),
  );

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !downloading) {
        dismissPopup();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [visible, downloading, dismissPopup]);

  const sizeMb = info?.download_size_bytes
    ? (info.download_size_bytes / (1024 * 1024)).toFixed(1)
    : null;

  return createPortal(
    <AnimatePresence>
      {visible && info?.available_version ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="update-dialog-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => !downloading && dismissPopup()}
            className="fixed inset-0 bg-[#121214]/70 backdrop-blur-[6px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.8 }}
            className="relative z-10 w-full max-w-[440px] rounded-[20px] border border-white/[0.10] bg-[#18181A] p-5 text-[#F4F4F6] shadow-[0_18px_40px_-6px_rgba(0,0,0,0.55),0_4px_12px_rgba(0,0,0,0.35)]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border ${
                    info.pending_restart
                      ? "border-[rgba(16,185,129,0.28)] bg-[rgba(16,185,129,0.14)] text-[#6EE7B7]"
                      : "border-[rgba(56,155,255,0.28)] bg-[rgba(56,155,255,0.14)] text-[#7DD3FC]"
                  }`}
                >
                  {info.pending_restart ? (
                    <CheckCircle2 className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  ) : (
                    <Sparkles className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#848690]">
                      Mise à jour TideNative
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        info.pending_restart
                          ? "bg-[rgba(16,185,129,0.15)] text-[#6EE7B7]"
                          : "bg-[rgba(56,155,255,0.16)] text-[#7DD3FC]"
                      }`}
                    >
                      {info.pending_restart ? "Prête" : "Disponible"}
                    </span>
                  </div>
                  <h2
                    id="update-dialog-title"
                    className="mt-0.5 text-[16px] font-semibold leading-[1.3] tracking-[-0.02em] text-[#F4F4F6]"
                  >
                    {info.pending_restart
                      ? `TideNative v${info.available_version} prête à installer`
                      : `Nouvelle version v${info.available_version}`}
                  </h2>
                </div>
              </div>

              {!downloading && (
                <button
                  type="button"
                  aria-label="Fermer la fenêtre de mise à jour"
                  onClick={dismissPopup}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-transparent text-[#848690] transition-all duration-120 hover:border-white/[0.08] hover:bg-[#26272B] hover:text-[#F4F4F6] active:scale-[0.94] cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              )}
            </div>

            {/* Version Diff & Release Notes Tray */}
            <div className="mt-4 rounded-[14px] border border-white/[0.07] bg-[#1E1F22] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[13px] font-medium tabular-nums">
                  <span className="rounded-[8px] border border-white/[0.07] bg-[#26272B] px-2 py-0.5 text-[#9A9BA3]">
                    v{info.current_version}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#848690]" strokeWidth={1.75} />
                  <span className="rounded-[8px] border border-[rgba(56,155,255,0.28)] bg-[rgba(56,155,255,0.14)] px-2 py-0.5 font-semibold text-[#7DD3FC]">
                    v{info.available_version}
                  </span>
                </div>

                {sizeMb && (
                  <span className="rounded-full bg-white/[0.07] px-2.5 py-0.5 text-[11px] font-medium text-[#D4D4D8] tabular-nums">
                    {info.is_delta ? "Delta · " : ""}
                    {sizeMb} Mo
                  </span>
                )}
              </div>

              {info.release_notes ? (
                <div className="border-t border-white/[0.06] pt-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#848690]">
                    Nouveautés
                  </p>
                  <p className="mt-1.5 max-h-32 overflow-y-auto whitespace-pre-line text-[13px] leading-[1.45] text-[#9A9BA3]">
                    {info.release_notes}
                  </p>
                </div>
              ) : (
                <p className="border-t border-white/[0.06] pt-2.5 text-[13px] leading-[1.45] text-[#9A9BA3]">
                  Améliorations de stabilité, performances et interface prêtes à être installées.
                </p>
              )}

              {downloading && (
                <div className="border-t border-white/[0.06] pt-3 space-y-2">
                  <div className="flex items-center justify-between text-[12px] font-medium tabular-nums">
                    <span className="text-[#9A9BA3]">
                      {info.is_delta
                        ? "Téléchargement du paquet delta…"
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

              {error && (
                <p className="rounded-[10px] border border-red-500/20 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
                  {error}
                </p>
              )}
            </div>

            {/* Footer Actions */}
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={downloading}
                onClick={dismissPopup}
                className="h-9 rounded-[10px] border border-white/[0.10] bg-[#26272B] px-3.5 text-[13px] font-medium text-[#D4D4D8] transition-all duration-120 hover:border-white/[0.18] hover:bg-[#2E3036] hover:text-[#F4F4F6] active:scale-[0.98] disabled:opacity-40 cursor-pointer"
              >
                Plus tard
              </button>

              {info.pending_restart ? (
                <button
                  type="button"
                  onClick={() => void applyAndRestart()}
                  className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-[#F4F4F6] px-4 text-[13px] font-semibold text-[#141416] transition-all duration-120 hover:bg-white active:scale-[0.98] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Redémarrer maintenant
                </button>
              ) : (
                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => void downloadUpdate()}
                  className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-[#F4F4F6] px-4 text-[13px] font-semibold text-[#141416] transition-all duration-120 hover:bg-white active:scale-[0.98] disabled:opacity-60 cursor-pointer tabular-nums"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {downloading ? `Téléchargement (${downloadPercent} %)` : "Mettre à jour"}
                </button>
              )}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
