import React from "react";
import { Alert, Linking } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import {
  MAX_STATS,
  StoredReadingStats,
} from "../../../adapters/services/StoredReadingStats";
import { en } from "../../i18n/en";
import { ContributeScreen } from "../settings/ContributeScreen";

jest.mock("expo-device", () => ({
  modelName: "Pixel 9",
  modelId: null,
  osVersion: "16",
  totalMemory: 12 * 1024 ** 3,
}));

const open = async () => {
  render(<ContributeScreen />);
  await act(async () => undefined);
};

describe("contribute", () => {
  beforeEach(() => AsyncStorage.clear());
  afterEach(() => jest.restoreAllMocks());

  it("offers no email before the first reading", async () => {
    await open();
    expect(screen.getByText(en.contribute.empty)).toBeTruthy();
    expect(screen.queryByText(en.contribute.openDraft)).toBeNull();
  });

  it("opens a draft with exactly what the screen shows", async () => {
    await new StoredReadingStats().save({
      startedAt: 1,
      outcome: "completed",
      pages: 2,
      words: 310,
      textMs: 420,
      loadMs: 1800,
      modelMs: 950,
    });
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await open();
    expect(openURL).not.toHaveBeenCalled();
    const shown = screen.getByText(/Pixel 9 12 GB/).props.children as string;
    expect(shown).toContain("pages: 2, words: 310");
    expect(shown).toContain("model loading: 1.8 s");

    await act(async () =>
      fireEvent.press(screen.getByText(en.contribute.openDraft))
    );
    const url = openURL.mock.calls[0][0];
    expect(url).toMatch(/^mailto:contact\.hemea@gmail\.com\?/);
    expect(decodeURIComponent(url.split("&body=")[1])).toBe(
      `${en.contribute.emailIntro}\n\n${shown}\n`
    );
  });

  it("gives the address when there is no email app", async () => {
    await new StoredReadingStats().save({ startedAt: 1, outcome: "completed" });
    jest.spyOn(Linking, "openURL").mockRejectedValue(new Error("no app"));
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    await open();
    await act(async () =>
      fireEvent.press(screen.getByText(en.contribute.openDraft))
    );
    expect(alert.mock.calls[0][1]).toContain("contact.hemea@gmail.com");
  });

  it("erases the measurements and stops keeping them when turned off", async () => {
    const stats = new StoredReadingStats();
    await stats.save({ startedAt: 1, outcome: "completed" });
    await open();
    const toggle = () => screen.getByLabelText(en.contribute.keepStats);
    await act(async () => fireEvent(toggle(), "valueChange", false));
    expect(screen.queryByText(en.contribute.openDraft)).toBeNull();

    // Une lecture en cours finit après la désactivation.
    await stats.save({ startedAt: 1, outcome: "completed" });
    expect(await stats.list()).toEqual([]);

    await act(async () => fireEvent(toggle(), "valueChange", true));
    await stats.save({ startedAt: 2, outcome: "completed" });
    expect(await stats.list()).toHaveLength(1);
  });

  it("completes a reading in place and keeps only the latest ones", async () => {
    const stats = new StoredReadingStats();
    for (let i = 1; i <= MAX_STATS + 2; i++) {
      stats.save({ startedAt: i, outcome: "interrupted" });
    }
    await stats.save({ startedAt: MAX_STATS + 2, outcome: "completed" });
    const list = await stats.list();
    expect(list).toHaveLength(MAX_STATS);
    expect(list[0]).toEqual({ startedAt: MAX_STATS + 2, outcome: "completed" });
    expect(list[1].outcome).toBe("interrupted");
  });
});
