import { renderHook, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { useProfileGuard } from "../useProfileGuard";

const mockExecute = jest.fn();
const mockContext = {
  isReady: true,
  bundle: { retrieveUserProfileUseCase: { execute: mockExecute } },
};
jest.mock("../../contexts/UseCasesContext", () => ({
  useUseCases: () => mockContext,
}));

describe("useProfileGuard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "error").mockImplementation();
  });
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ["no profile", () => Promise.resolve(null), 1],
    ["a profile", () => Promise.resolve({ id: "1" }), 0],
    ["an unreadable profile", () => Promise.reject(new Error("locked")), 0],
  ])("with %s, redirects or not", async (_case, read, redirections) => {
    mockExecute.mockImplementation(read);
    const { result } = renderHook(() => useProfileGuard());
    await waitFor(() => expect(result.current.checking).toBe(false));
    expect(router.replace).toHaveBeenCalledTimes(redirections);
  });
});
