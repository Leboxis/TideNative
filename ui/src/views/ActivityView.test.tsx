import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { commands } from "@/bindings";
import { usePlaybackStore } from "@/stores/playbackStore";
import { ActivityView } from "./ActivityView";

const EMPTY_STATS = {
  total_plays: 0,
  total_secs: 0,
  plays_last_30_days: 0,
  secs_last_30_days: 0,
  unique_artists: 0,
  top_tracks: [],
  top_artists: [],
  recent_plays: [],
};

describe("ActivityView Last.fm authorization", () => {
  beforeEach(() => {
    usePlaybackStore.setState({
      playbackState: "Stopped",
      currentTrack: null,
      lastfm: { connected: false, username: null, enabled: false },
    });
  });

  it("uses the browser token flow and never asks for a password", async () => {
    const statsSpy = vi
      .spyOn(commands, "getActivityStats")
      .mockResolvedValue({ status: "ok", data: EMPTY_STATS });
    const beginSpy = vi.spyOn(commands, "beginLastfmAuth").mockResolvedValue({
      status: "ok",
      data: {
        token: "token-123",
        auth_url: "https://www.last.fm/api/auth/?api_key=key&token=token-123",
      },
    });
    const completeSpy = vi.spyOn(commands, "completeLastfmAuth").mockResolvedValue({
      status: "ok",
      data: { connected: true, username: "Kedi", enabled: true },
    });

    render(<ActivityView />);

    fireEvent.click(await screen.findByRole("button", { name: /connecter last\.fm/i }));

    expect(screen.queryByLabelText(/mot de passe/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/nom d'utilisateur/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/api key/i), {
      target: { value: "key" },
    });
    fireEvent.change(screen.getByLabelText(/shared secret/i), {
      target: { value: "secret" },
    });
    fireEvent.click(screen.getByRole("button", { name: /continuer vers last\.fm/i }));

    await waitFor(() => expect(beginSpy).toHaveBeenCalledWith("key", "secret"));
    expect(
      await screen.findByText(/autorisez tidenative dans la page last\.fm/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /j'ai autorisé/i }));

    await waitFor(() =>
      expect(completeSpy).toHaveBeenCalledWith("key", "secret", "token-123"),
    );
    expect(usePlaybackStore.getState().lastfm.connected).toBe(true);

    statsSpy.mockRestore();
    beginSpy.mockRestore();
    completeSpy.mockRestore();
  });
});
