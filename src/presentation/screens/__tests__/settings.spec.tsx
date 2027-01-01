import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import { en } from "../../i18n/en";
import { LanguageProvider } from "../../i18n";
import { AboutScreen } from "../settings/AboutScreen";
import { HelpCenterScreen } from "../settings/HelpCenterScreen";
import { LanguageSettingsScreen } from "../settings/LanguageSettingsScreen";
import { PrivacySecurityScreen } from "../settings/PrivacySecurityScreen";
import { ProfileScreen } from "../settings/ProfileScreen";
import { SettingsScreen } from "../settings/SettingsScreen";

const mockRepository = { retrieve: jest.fn(), save: jest.fn() };
jest.mock("../../../infrastructure/repositories/RepositoryFactory", () => ({
  RepositoryFactory: { getUserProfileRepository: async () => mockRepository },
}));

const press = (text: string) =>
  act(async () => fireEvent.press(screen.getByText(text)));

describe("settings", () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([
    [en.settings.profile, "/settings/profile"],
    [en.settings.language, "/settings/language"],
    [en.settings.sync, "/settings/sync"],
    [en.settings.database, "/settings/database"],
    [en.settings.privacy, "/settings/privacy"],
    [en.settings.contribute, "/settings/contribute"],
    [en.settings.help, "/settings/help"],
    [en.settings.about, "/settings/about"],
  ])("opens %s", async (title, route) => {
    render(<SettingsScreen />);
    await press(title);
    expect(router.push).toHaveBeenCalledWith(route);
  });

  it("changes the language at once", async () => {
    render(
      <LanguageProvider>
        <LanguageSettingsScreen />
      </LanguageProvider>
    );
    await act(async () => fireEvent.press(screen.getByTestId("language-fr")));
    expect(screen.getByText("Langue du téléphone")).toBeTruthy();
  });

  it.each([AboutScreen, HelpCenterScreen, PrivacySecurityScreen])(
    "no longer mentions the former cloud reading",
    (Screen) => {
      render(<Screen />);
      expect(JSON.stringify(screen.toJSON())).not.toMatch(/Mistral|API key/);
    }
  );

  it("restores the profile when an edit is cancelled", async () => {
    mockRepository.retrieve.mockResolvedValue({
      id: "1",
      firstName: "Ada",
      lastName: "Lovelace",
      name: "Ada Lovelace",
      birthDate: new Date(1990, 0, 1),
      gender: "female",
    });
    render(<ProfileScreen />);
    await act(async () => undefined);
    await act(async () =>
      fireEvent.press(screen.getByLabelText(en.common.edit))
    );
    fireEvent.changeText(screen.getByDisplayValue("Ada"), "Grace");
    await press(en.common.cancel);
    expect(screen.getByText("Ada")).toBeTruthy();
    expect(mockRepository.save).not.toHaveBeenCalled();
  });
});
